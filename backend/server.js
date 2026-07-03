require('dotenv').config();
const express = require('express'); // Librería que permite generar servidores JS
const cors = require('cors'); // Permite la ejecución de scripts entre máquinas distintas (cliente - servidor)
const mongoose = require('mongoose'); // ORM para trabajar con express (Object Relational Mapping)
const bcrypt = require('bcryptjs'); // Librería para encriptar contraseñas
const dns = require("node:dns/promises");

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());

dns.setServers(["1.1.1.1"]);

const uri = process.env.URI

// Crear la conexion con MongoDB
mongoose.connect(uri)
    .then(() => console.log('Conexión Exitosa!'))
    .catch((err) => console.error('Error al conectar a la DB: ', err));

// Chequeamos el puerto en el que efectivamente está corriendo la app
app.listen(PORT, () => {
    console.log(`Servidor corriendo en el puerto ${PORT}`);
});

// ============================================================
// ESQUEMAS
// ============================================================

// Sub-esquema de dirección. Ya no es un arreglo: cada usuario tiene UNA sola dirección (Object).
const direccionSchema = new mongoose.Schema({
    comuna: { type: String, required: true },
    calle: { type: String, required: true },
    numero: { type: String, required: true },
    departamento: { type: String } // depto/oficina, opcional
}, { _id: false });

// Creamos la ENTIDAD/MODELO Usuario en mongoose (ORM)
const usuarioSchema = new mongoose.Schema({
    nombre: {
        type: String,
        required: true
    },
    rut: {
        type: String,
        required: true,
        unique: true,
        // Formato esperado: 12345678-9 (con guión y dígito verificador, ya validado en el frontend)
        match: [/^[0-9]+-[0-9kK]{1}$/, 'El RUT debe incluir el dígito verificador (ej: 12345678-9)']
    },
    correo: {
        type: String,
        required: true,
        unique: true,
        match: [/^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,6}$/, 'Correo inválido']
    },
    telefono: {
        type: String
    },
    fechaNacimiento: {
        type: Date,
        validate: {
            validator: function (value) {
                // Si no viene fecha, no valida (no es obligatorio); si viene, debe ser anterior a hoy
                return !value || value < new Date();
            },
            message: 'La fecha de nacimiento debe ser una fecha válida y anterior a la fecha actual'
        }
    },
    nacionalidad: {
        type: String,
        required: true // Código ISO-3166 Alpha-2 (ej: CL, AR, PE)
    },
    genero: {
        type: String,
        enum: {
            values: ['M', 'F', 'O'],
            message: 'El género debe ser M, F u O'
        }
    },
    direccion: {
        type: direccionSchema,
        required: true
    },
    contrasena: {
        type: String,
        required: true // Se almacena hasheada con bcrypt
    },
    fechaRegistro: {
        type: Date,
        default: Date.now // Se asigna automáticamente al crear el documento
    },
    activo: {
        type: Boolean,
        default: true
    }
});

const paisSchema = new mongoose.Schema({
    nameES: String,
    nameEN: String,
    iso2: String,
    iso3: String,
    phoneCode: String
})

// Esquema/entidad Curso: relación 1:N con Usuario (un usuario puede tener 0 o muchos cursos,
// cada curso pertenece a un único usuario).
const cursoSchema = new mongoose.Schema({
    usuario: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario',
        required: true
    },
    nombre: {
        type: String,
        required: true
    },
    institucion: {
        type: String,
        required: true
    },
    modalidad: {
        type: String // ej: Presencial, Online, Mixta
    },
    horas: {
        type: Number
    },
    fechaInicio: {
        type: Date
    },
    fechaTermino: {
        type: Date
    },
    estado: {
        type: String // ej: En curso, Finalizado, Suspendido
    },
    instructor: {
        type: String
    },
    certificado: {
        type: Boolean,
        default: false
    }
});

// ============================================================
// MODELOS (OBJETOS en mongoose, usando el esquema como patrón/base)
// ============================================================

const Usuario = mongoose.model('Usuario', usuarioSchema, 'usuarios');
const Pais = mongoose.model('Pais', paisSchema, 'paises');
const Curso = mongoose.model('Curso', cursoSchema, 'cursos');

// ============================================================
// ENDPOINTS - USUARIO
// ============================================================

// Crear el ENDPOINT para recibir los datos de usuario
app.post('/guardarUsuario', async (req, res) => {
    try {
        // Leemos la data desde el BODY (cuerpo) de la REQUEST (solicitud)
        const { nombre, rut, correo, telefono, fechaNacimiento, contrasena, nacionalidad, genero, direccion } = req.body;
        const direccionUsuario = JSON.parse(direccion);

        const salt = bcrypt.genSaltSync(10);
        const contrasenaEncriptada = bcrypt.hashSync(contrasena, salt);

        // Instanciamos el OBJETO Usuario con los valores obtenidos desde la REQUEST
        const nuevoUsuario = new Usuario({
            nombre,
            rut,
            correo,
            telefono,
            fechaNacimiento,
            contrasena: contrasenaEncriptada,
            nacionalidad,
            genero,
            direccion: direccionUsuario
        });

        // Le indicamos al ORM que debe PERSISTIR ese OBJETO
        await nuevoUsuario.save();
        res.status(200).json({ message: 'Datos Guardados correctamente.' });
    } catch (err) {
        res.status(500).json({ message: 'Error al guardar los datos: ', error: err.message });
    }
});

// Crear el ENDPOINT para leer los datos de usuario
app.get('/obtenerUsuarios', async (req, res) => {
    try {
        // Obtenemos una lista de usuarios desde DB
        const usuarios = await Usuario.aggregate([{ // Colección principal desde la que queremos obtener datos
            $lookup: {
                from: 'paises', // Colección que contiene los datos que queremos agregar
                localField: 'nacionalidad', // Campo de la colección principal que tiene la data relacionada
                foreignField: 'iso2', // Campo en la colección agregada que tiene el dato real
                as: 'paisOrigen' // Alias o nombre que le daremos a la agregación
            }
        }]);

        res.status(200).json(usuarios);
    } catch (err) {
        res.status(500).json({ message: 'Error al obtener los datos: ', error: err.message });
    }
});

// ============================================================
// ENDPOINTS - PAIS
// ============================================================

// Crear el ENDPOINT para leer los datos de paises
app.get('/obtenerPaises', async (req, res) => {
    try {
        // Obtenemos una lista de paises desde DB
        const paises = await Pais.find();
        res.status(200).json(paises);
    } catch (err) {
        res.status(500).json({ message: 'Error al obtener los datos: ', error: err.message });
    }
});

// ============================================================
// ENDPOINTS - CURSO
// ============================================================

// Crear el ENDPOINT para persistir un curso, asociado a un usuario
app.post('/guardarCurso', async (req, res) => {
    try {
        const {
            usuario,
            nombre,
            institucion,
            modalidad,
            horas,
            fechaInicio,
            fechaTermino,
            estado,
            instructor,
            certificado
        } = req.body;

        const nuevoCurso = new Curso({
            usuario,
            nombre,
            institucion,
            modalidad,
            horas,
            fechaInicio,
            fechaTermino,
            estado,
            instructor,
            certificado: certificado === true || certificado === 'true'
        });

        await nuevoCurso.save();
        res.status(200).json({ message: 'Curso guardado correctamente.' });
    } catch (err) {
        res.status(500).json({ message: 'Error al guardar el curso: ', error: err.message });
    }
});

// Crear el ENDPOINT para consultar UN curso puntual, incluyendo los datos del usuario dueño ($lookup)
app.get('/obtenerCurso/:id', async (req, res) => {
    try {
        const curso = await Curso.aggregate([
            { $match: { _id: new mongoose.Types.ObjectId(req.params.id) } },
            {
                $lookup: {
                    from: 'usuarios', // Colección que contiene los datos del usuario dueño del curso
                    localField: 'usuario', // Campo en Curso que referencia al usuario
                    foreignField: '_id', // Campo en Usuario que se relaciona
                    as: 'usuarioInfo' // Alias de la agregación
                }
            }
        ]);

        if (!curso.length) {
            return res.status(404).json({ message: 'Curso no encontrado' });
        }

        res.status(200).json(curso[0]);
    } catch (err) {
        res.status(500).json({ message: 'Error al obtener el curso: ', error: err.message });
    }
});

// Crear el ENDPOINT para listar TODOS los cursos, trayendo también los datos del usuario dueño
app.get('/obtenerCursos', async (req, res) => {
    try {
        const cursos = await Curso.aggregate([
            {
                $lookup: {
                    from: 'usuarios',
                    localField: 'usuario',
                    foreignField: '_id',
                    as: 'usuarioInfo'
                }
            }
        ]);

        res.status(200).json(cursos);
    } catch (err) {
        res.status(500).json({ message: 'Error al obtener los cursos: ', error: err.message });
    }
});
