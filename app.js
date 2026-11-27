const firebaseConfig = {
    apiKey: "AIzaSyC1AqkkxcccXTjKyXh8P_135IyIaD19_yI",
    authDomain: "mi-album-938f8.firebaseapp.com",
    projectId: "mi-album-938f8",
    storageBucket: "mi-album-938f8.firebasestorage.app",
    messagingSenderId: "412932382242",
    appId: "1:412932382242:web:11f9eda3b70ca5c096b47b",
    measurementId: "G-4S1L2DLRSL"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

let fotoBase64Actual = null;
let categoriaFiltro = 'todas';

const inputFoto = document.getElementById('input-foto');
const previewContainer = document.getElementById('preview-container');
const imgPreview = document.getElementById('img-preview');

inputFoto.addEventListener('change', (e) => {
    const archivo = e.target.files[0];
    if (!archivo) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const MAX_WIDTH = 800;
            const scaleSize = MAX_WIDTH / img.width;
            canvas.width = img.width > MAX_WIDTH ? MAX_WIDTH : img.width;
            canvas.height = img.width > MAX_WIDTH ? img.height * scaleSize : img.height;

            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

            fotoBase64Actual = canvas.toDataURL('image/jpeg', 0.7);
            imgPreview.src = fotoBase64Actual;
            previewContainer.classList.remove('hidden');
        };
        img.src = event.target.result;
    };
    reader.readAsDataURL(archivo);
});

const btnGuardar = document.getElementById('btn-guardar');
btnGuardar.addEventListener('click', async () => {
    if (!fotoBase64Actual) return;

    btnGuardar.disabled = true;
    btnGuardar.textContent = 'Subiendo...';

    const titulo = document.getElementById('titulo-foto').value.trim() || 'Sin descripción';
    const categoria = document.getElementById('categoria-foto').value;
    const fecha = new Date().toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });

    try {
        await db.collection('fotos').add({
            imagen: fotoBase64Actual,
            titulo: titulo,
            categoria: categoria,
            fecha: fecha,
            creadoEn: firebase.firestore.FieldValue.serverTimestamp()
        });
        limpiarFormulario();
    } catch (error) {
        alert('Error al subir la foto: ' + error.message);
    } finally {
        btnGuardar.disabled = false;
        btnGuardar.textContent = 'Guardar Foto';
    }
});

document.getElementById('btn-cancelar').addEventListener('click', limpiarFormulario);

function limpiarFormulario() {
    fotoBase64Actual = null;
    inputFoto.value = '';
    document.getElementById('titulo-foto').value = '';
    previewContainer.classList.add('hidden');
}

let todasLasFotos = [];

db.collection('fotos').orderBy('creadoEn', 'desc').onSnapshot((snapshot) => {
    todasLasFotos = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
    }));
    renderizarGaleria();
});

function renderizarGaleria() {
    const galeria = document.getElementById('galeria');
    galeria.innerHTML = '';

    const filtradas = categoriaFiltro === 'todas'
        ? todasLasFotos
        : todasLasFotos.filter(f => f.categoria === categoriaFiltro);

    if (filtradas.length === 0) {
        galeria.innerHTML = '<p style="grid-column: 1/-1; text-align:center; color:#8e8e93; margin-top:20px;">No hay fotos en este apartado aún.</p>';
        return;
    }

    filtradas.forEach(foto => {
        const card = document.createElement('div');
        card.className = 'foto-card';
        card.innerHTML = `
            <img src="${foto.imagen}" alt="${foto.titulo}">
            <div class="foto-info">
                <span class="foto-badge">${foto.categoria}</span>
                <span class="foto-titulo">${foto.titulo}</span>
                <span class="foto-fecha">${foto.fecha}</span>
                <button class="btn-borrar" onclick="borrarFoto('${foto.id}')">Eliminar</button>
            </div>
        `;
        galeria.appendChild(card);
    });
}

async function borrarFoto(id) {
    if (!confirm('¿Eliminar esta foto para ambos?')) return;
    await db.collection('fotos').doc(id).delete();
}

document.querySelectorAll('.tab').forEach(boton => {
    boton.addEventListener('click', () => {
        document.querySelector('.tab.active').classList.remove('active');
        boton.classList.add('active');
        categoriaFiltro = boton.dataset.cat;
        renderizarGaleria();
    });
});
