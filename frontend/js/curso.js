window.onload = function () {
    cargarUsuarios();
};

async function cargarUsuarios() {
    try {
        const response = await fetch('http://localhost:3000/obtenerUsuarios');
        const usuarios = await response.json();

        const select = document.getElementById('selectUsuario');
        usuarios.forEach(usuario => {
            const opcion = document.createElement('option');
            opcion.value = usuario._id;
            opcion.textContent = `${usuario.nombre} (${usuario.rut})`;
            select.appendChild(opcion);
        });
    } catch (error) {
        console.log('Ha ocurrido un error al cargar los usuarios: ', error);
    }
};

function validarFormularioCurso() {
    let selectUsuario = document.getElementById('selectUsuario');
    let inputNombreCurso = document.getElementById('inputNombreCurso');
    let inputInstitucion = document.getElementById('inputInstitucion');
    let formularioValido = true;

    if (!validarSelect(selectUsuario)) {
        formularioValido = false;
    }
    if (!validarInput(inputNombreCurso)) {
        formularioValido = false;
    }
    if (!validarInput(inputInstitucion)) {
        formularioValido = false;
    }

    if (formularioValido) {
        const formulario = document.getElementById('formularioCurso');
        const dataForm = new FormData(formulario);

        // El checkbox solo viaja en el FormData si está marcado; forzamos el valor explícito
        const checkCertificado = document.getElementById('checkCertificado');
        dataForm.set('certificado', checkCertificado.checked ? 'true' : 'false');

        const datos = Object.fromEntries(dataForm.entries());

        const enviarFormulario = async () => {
            try {
                const response = await fetch('http://localhost:3000/guardarCurso', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(datos)
                });

                if (!response.ok) {
                    throw new Error(`Error HTTP: ${response.status}`);
                } else {
                    window.location.href = './cursos.html';
                }

                const data = await response.json();
                console.log("Datos recibidos:", data);
            } catch (error) {
                console.error("Error:", error);
            }
        };
        enviarFormulario();
    } else {
        alert('Debe completar los campos resaltados para enviar el formulario');
    }
};

function validarInput(input) {
    return input.value !== '' ? inputValido(input) : inputInvalido(input);
}

function validarSelect(select) {
    return select.value !== '' ? inputValido(select) : inputInvalido(select);
}

function inputInvalido(input) {
    input.classList.add('alerta');
    input.classList.add('is-invalid');
    return false
};

function inputValido(input) {
    input.classList.remove('alerta');
    input.classList.remove('is-invalid');
    input.classList.add('is-valid');
    return true
};
