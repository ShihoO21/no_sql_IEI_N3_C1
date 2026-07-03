window.onload = function () {
    obtenerCursos();
}

function obtenerCursos() {
    const enviarFormulario = async () => {
        try {
            // Llamamos al ENDPOINT para obtener los cursos junto con los datos del usuario dueño
            const response = await fetch('http://localhost:3000/obtenerCursos');
            const cursos = await response.json();

            console.log(cursos);

            new DataTable('#cursos', {
                data: cursos,
                columns: [
                    {
                        // El usuario viene en la entidad "Usuario" con el nombre completo en un solo campo
                        data: 'usuarioInfo[0].nombre',
                        defaultContent: 'Usuario no encontrado'
                    },
                    { data: 'nombre' },
                    { data: 'institucion' },
                    { data: 'modalidad', defaultContent: '' },
                    { data: 'horas', defaultContent: '' },
                    {
                        data: 'fechaInicio',
                        defaultContent: '',
                        render: function (data, type) {
                            if (type === 'sort' || type === 'type') return data;
                            if (!data) return '';
                            return new Date(data).toLocaleDateString('es-CL', {
                                year: 'numeric', month: '2-digit', day: '2-digit'
                            });
                        }
                    },
                    {
                        data: 'fechaTermino',
                        defaultContent: '',
                        render: function (data, type) {
                            if (type === 'sort' || type === 'type') return data;
                            if (!data) return '';
                            return new Date(data).toLocaleDateString('es-CL', {
                                year: 'numeric', month: '2-digit', day: '2-digit'
                            });
                        }
                    },
                    { data: 'estado', defaultContent: '' },
                    { data: 'instructor', defaultContent: '' },
                    {
                        data: 'certificado',
                        render: function (data) {
                            return data ? 'Sí' : 'No';
                        }
                    }
                ]
            });
        } catch (err) {
            console.log('Error al obtener los datos: ', err)
        }
    }
    enviarFormulario();
};
