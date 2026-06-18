const API = 'https://jsonplaceholder.typicode.com/photos'
let modalBS

// Atajo para getElementById.
const el = id => document.getElementById(id)

// Escapa comillas simples para uso seguro dentro de atributos HTML onclick.
const esc = s => String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'")

window.onload = () => {
    modalBS = new bootstrap.Modal(el('popUp'))
    getObjects()
}

// Conexión con la API usando Fetch y Promesas.
const request = (method, path = '', data) =>
    fetch(API + path, {
        method,
        headers: data ? { 'Content-Type': 'application/json' } : undefined,
        body:    data ? JSON.stringify(data) : undefined
    }).then(r => r.ok ? (r.status === 204 ? null : r.json()) : Promise.reject(r.statusText))

// Promesas.
const loadObjects  = ()       => request('GET').then(list => list.slice(0, 20))
const addObject    = data     => request('POST', '', data)
const removeObject = id       => request('DELETE', '/' + id)
const modifyObject = (id, data) => request('PUT', '/' + id, data)

// Funciones para las promesas.

function getObjects() {
    setStatus('<span class="spinner-border spinner-border-sm me-1"></span> Cargando...')
    loadObjects()
        .then(datos => {
            el('tablaBody').innerHTML = datos.map(crearFila).join('')
            setStatus(`<i class="bi bi-check-circle-fill text-success me-1"></i>Se cargaron ${datos.length} registros.`)
        })
        .catch(() => setStatus('<i class="bi bi-x-circle-fill text-danger me-1"></i>Error al cargar los registros.'))
}

function saveObject() {
    const data = leerFormulario()
    if (!validar(data)) return

    addObject(data)
        .then(response => {
            // La API devuelve el objeto con el id asignado; 
            // combinamos la respuesta con los datos del form.
            const foto = { ...response, ...data }
            el('tablaBody').insertAdjacentHTML('afterbegin', crearFila(foto, true))
            // Quita el resaltado verde después de 3 segundos.
            setTimeout(() => filaDeId(foto.id)?.classList.remove('fila-nueva'), 3000)
            setStatus(`<i class="bi bi-check-circle-fill text-success me-1"></i>¡Foto agregada con ID ${foto.id}!`)
            modalBS.hide()
        })
        .catch(() => setStatus('<i class="bi bi-x-circle-fill text-danger me-1"></i>Error al crear el objeto.'))
}

function deleteObject(id) {
    if (!confirm(`¿Eliminar el objeto con ID ${id}?`)) return

    // Borramos de la tabla sin importar si la API falla.
    removeObject(id)
        .catch(console.error)
        .finally(() => {
            filaDeId(id)?.remove()
            setStatus(`<i class="bi bi-trash-fill text-danger me-1"></i>Objeto con ID ${id} eliminado.`)
        })
}

function updateObject() {
    const id   = el('popId').value
    const data = leerFormulario()
    if (!validar(data)) return

    // Actualizamos la fila sin importar si la API falla.
    modifyObject(id, data)
        .catch(console.error)
        .finally(() => {
            const fila = filaDeId(id)
            if (fila) {
                fila.cells[1].textContent = data.albumId
                fila.cells[2].textContent = data.title
                fila.cells[3].innerHTML   = miniatura(data.thumbnailUrl)
            }
            setStatus(`<i class="bi bi-pencil-fill text-warning me-1"></i>Objeto con ID ${id} actualizado.`)
            modalBS.hide()
        })
}

// Funciones para manejar el formulario del modal.

function abrirAgregar() {
    el('popUpLabel').textContent       = 'Agregar foto'
    el('grupoId').style.display        = 'none'
    el('btnGuardar').style.display     = 'inline-block'
    el('btnActualizar').style.display  = 'none'
    limpiarFormulario()
    modalBS.show()
}

function abrirEditar(id, albumId, title) {
    el('popUpLabel').textContent       = 'Editar foto'
    el('grupoId').style.display        = 'block'
    el('btnGuardar').style.display     = 'none'
    el('btnActualizar').style.display  = 'inline-block'
    el('popId').value                  = id
    el('popAlbumId').value             = albumId
    el('popTitle').value               = title
    el('popUrl').value                 = ''
    el('popThumb').value               = ''
    modalBS.show()
}

// Ustilidades para manejar el formulario del modal. 

// Lee los campos del modal y devuelve un objeto listo para la API.
function leerFormulario() {
    return {
        albumId:      el('popAlbumId').value.trim(),
        title:        el('popTitle').value.trim(),
        url:          el('popUrl').value.trim(),
        thumbnailUrl: el('popThumb').value.trim()
    }
}

function limpiarFormulario() {
    ;['popId', 'popAlbumId', 'popTitle', 'popUrl', 'popThumb'].forEach(id => el(id).value = '')
}

function validar({ albumId, title }) {
    if (!albumId || !title) {
        setStatus('<i class="bi bi-exclamation-triangle-fill text-warning me-1"></i>Completá al menos Album ID y Título.')
        return false
    }
    return true
}

// Busca la fila de la tabla cuyo primer <td> coincide con el id dado.
function filaDeId(id) {
    return [...document.querySelectorAll('#tablaBody tr')]
        .find(tr => tr.cells[0]?.textContent == id)
}

function miniatura(src) {
    return src
        ? `<img src="${src}" alt="thumb">`
        : '<span class="text-muted">—</span>'
}

function crearFila(foto, nueva = false) {
    return `
        <tr${nueva ? ' class="fila-nueva"' : ''}>
            <td>${foto.id}</td>
            <td>${foto.albumId}</td>
            <td>${foto.title}</td>
            <td>${miniatura(foto.thumbnailUrl)}</td>
            <td>
                <button class="btn btn-warning btn-sm me-1" onclick="abrirEditar(${foto.id}, ${foto.albumId}, '${esc(foto.title)}')">
                    <i class="bi bi-pencil"></i>
                </button>
                <button class="btn btn-danger btn-sm" onclick="deleteObject(${foto.id})">
                    <i class="bi bi-trash"></i>
                </button>
            </td>
        </tr>`
}

// Quita el resaltado verde de la fila nueva después de 3 segundos.
function setStatus(html) {
    el('status').innerHTML = html
}