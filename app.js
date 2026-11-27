let db;
let fotoBase64Actual = null;
let categoriaFiltro = 'todas';

// 1. Inicializar Base de Datos interna del navegador (IndexedDB)
const firebaseConfig = {
  apiKey: "AIzaSyC1AqkkxcccXTjKyXh8P_i35IyIaD19_yI",
  authDomain: "mi-album-938f8.firebaseapp.com",
  projectId: "mi-album-938f8",
  storageBucket: "mi-album-938f8.firebasestorage.app",
  messagingSenderId: "412932382242",
  appId: "1:412932382242:web:11f9eda3b70ca5c096b47b",
  measurementId: "G-4S1L2DLRSL"
};

request.onupgradeneeded = (e) => {
    db = e.target.result;
    if (!db.objectStoreNames.contains('fotos')) {
        db.createObjectStore('fotos', { keyPath: 'id', autoIncrement: true });
    }
};

request.onsuccess = (e) => {
    db = e.target.result;
    mostrarFotos();
};

// 2. Capturar foto desde cámara o galería y comprimirla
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
            // Redimensionar para optimizar espacio en iPhone
            const canvas = document.createElement('canvas');
            const MAX_WIDTH = 900;
            const scaleSize = MAX_WIDTH / img.width;
            canvas.width = img.width > MAX_WIDTH ? MAX_WIDTH : img.width;
            canvas.height = img.width > MAX_WIDTH ? img.height * scaleSize : img.height;

            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

            fotoBase64Actual = canvas.toDataURL('image/jpeg', 0.8);
            imgPreview.src = fotoBase64Actual;
            previewContainer.classList.remove('hidden');
        };
        img.src = event.target.result;
    };
    reader.readAsDataURL(archivo);
});

// 3. Guardar foto en IndexedDB
document.getElementById('btn-guardar').addEventListener('click', () => {
    if (!fotoBase64Actual) return;

    const titulo = document.getElementById('titulo-foto').value.trim() || 'Sin descripción';
    const categoria = document.getElementById('categoria-foto').value;
    const fecha = new Date().toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });

    const transaction = db.transaction(['fotos'], 'readwrite');
    const store = transaction.objectStore('fotos');
    store.add({ imagen: fotoBase64Actual, titulo, categoria, fecha });

    transaction.oncomplete = () => {
        limpiarFormulario();
        mostrarFotos();
    };
});

document.getElementById('btn-cancelar').addEventListener('click', limpiarFormulario);

function limpiarFormulario() {
    fotoBase64Actual = null;
    inputFoto.value = '';
    document.getElementById('titulo-foto').value = '';
    previewContainer.classList.add('hidden');
}

// 4. Mostrar y filtrar fotos
function mostrarFotos() {
    const galeria = document.getElementById('galeria');
    galeria.innerHTML = '';

    const transaction = db.transaction(['fotos'], 'readonly');
    const store = transaction.objectStore('fotos');
    const request = store.getAll();

    request.onsuccess = () => {
        const fotos = request.result.reverse(); // Más recientes primero
        const filtradas = categoriaFiltro === 'todas' 
            ? fotos 
            : fotos.filter(f => f.categoria === categoriaFiltro);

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
                    <button class="btn-borrar" onclick="borrarFoto(${foto.id})">Eliminar</button>
                </div>
            `;
            galeria.appendChild(card);
        });
    };
}

function borrarFoto(id) {
    if (!confirm('¿Eliminar esta foto?')) return;
    const transaction = db.transaction(['fotos'], 'readwrite');
    transaction.objectStore('fotos').delete(id);
    transaction.oncomplete = () => mostrarFotos();
}

// 5. Cambio de pestañas (Cine, Salidas, etc.)
document.querySelectorAll('.tab').forEach(boton => {
    boton.addEventListener('click', () => {
        document.querySelector('.tab.active').classList.remove('active');
        boton.classList.add('active');
        categoriaFiltro = boton.dataset.cat;
        mostrarFotos();
    });
});
