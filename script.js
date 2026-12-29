// 1. IMPORTACIONES
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getDatabase, ref, push, onValue, limitToLast, query, set } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js";

// 2. CONFIGURACIÓN DE FIREBASE
const firebaseConfig = {
    apiKey: "AIzaSyC34X4eikjCb5q1kOe479kV1hi9Yf6KpjE",
    authDomain: "pedidos-power.firebaseapp.com",
    databaseURL: "https://pedidos-power-default-rtdb.firebaseio.com",
    projectId: "pedidos-power",
    storageBucket: "pedidos-power.firebasestorage.app",
    messagingSenderId: "269752304723",
    appId: "1:269752304723:web:ab7ccac47a7859ce0672a6"
};

const app = initializeApp(firebaseConfig);
const database = getDatabase(app);

// 3. VARIABLES DE CONTROL Y SONIDO
let historialCargado = false;
const sonidoNotificacion = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
sonidoNotificacion.volume = 1.0;

const precios = {
    // Churrasquitos
    C_Especial_Power: 14000,
    C_Rubio: 14000,
    C_Especial_Pollo_Pepperoni: 13000,
    C_Carne_Mozza: 12000,
    C_Pollo_Mozza: 10000,
    C_Carne: 10000,
    C_Mixto: 9000,
    C_Pollo: 8000,
    Combo_P1: 20000,
    Combo_P2: 25000,
    Combo_P3: 25000,
    Combo_P4: 27000,
    Combo_P5: 30000,
    Combo_P6: 22000,
    Combo_P7: 27000,
    Combo_P8: 30000,
    Combo_P9: 30000,
    
    // Lomitos
    Lomito_Mixto: 28000,
    Lomito_Carne: 32000,
    Combo_Lomito_Mixto: 38000,
    Combo_Lomito_Carne: 42000,
    Promo_2_Lomito_Mixto: 50000,
    
    // Otros
    qty_papita: 10000,
    qty_gas1l: 10000,
    qty_gas250: 4000,
    qty_salsa: 1000
};

// Lo que verá el cocinero en su pantalla
const nombresProductos = {
    C_Especial_Power: "Power",
    C_Rubio: "Rúbio",
    C_Especial_Pollo_Pepperoni: "Pollo + Pepperoni",
    C_Carne_Mozza: "Carne + Mozzarella",
    C_Pollo_Mozza: "Pollo + Mozzarella",
    C_Carne: "Carne",
    C_Mixto: "Mixto",
    C_Pollo: "Pollo",
    Combo_P1: "Combo P1",
    Combo_P2: "Combo P2",
    Combo_P3: "Combo P3",
    Combo_P4: "Combo P4",
    Combo_P5: "Combo P5",
    Combo_P6: "Combo P6",
    Combo_P7: "Combo P7",
    Combo_P8: "Combo P8",
    Combo_P9: "Combo P9",
    
    Lomito_Mixto: "Lomito Mixto",
    Lomito_Carne: "Lomito Carne",
    Combo_Lomito_Mixto: "Combo Mixto",
    Combo_Lomito_Carne: "Combo de Carne",
    Promo_2_Lomito_Mixto: "Promo 2 Lomito Mixto",
    
    qty_papita: "PAPITAS",
    qty_gas1l: "GAS1L",
    qty_gas250: "GAS250",
    qty_salsa: "SALSA"
};

window.mostrarGrupo = (grupoId) => {
    document.querySelectorAll('.grupo-productos').forEach(grupo => {
        grupo.style.display = grupo.id === `grupo-${grupoId}` ? 'block' : 'none';
    });

    document.querySelectorAll('.btn-cat').forEach(boton => {
        boton.classList.toggle('active', boton.id === `btn-${grupoId}`);
    });
};
// 4. MEJORA: NOTIFICACIÓN UNIFICADA (BARRITA + CUADRO VERDE)
function mostrarNotificacionCompleta(nombreCliente) {
    // 1. SONIDO
    sonidoNotificacion.currentTime = 0;
    sonidoNotificacion.play().catch(e => console.log("Permiso de audio requerido"));

    // 2. CUADRO VERDE INTERNO (App abierta)
    const aviso = document.createElement('div');
    aviso.style = `
        position: fixed; top: 20px; left: 50%; transform: translateX(-50%);
        background-color: #4CAF50; color: white; padding: 12px 25px;
        border-radius: 8px; font-weight: bold; box-shadow: 0 5px 15px rgba(0,0,0,0.3);
        z-index: 10000; font-family: sans-serif; text-align: center;
        border: 2px solid white; animation: slideDown 0.5s ease-out; min-width: 280px;
    `;
    aviso.innerHTML = `🔔 El pedido de <b>${nombreCliente}</b> está listo`;
    document.body.appendChild(aviso);

    setTimeout(() => {
        aviso.style.animation = "slideUp 0.5s ease-in";
        setTimeout(() => aviso.remove(), 500);
    }, 5000);

    // 3. BARRITA DE SISTEMA (App en segundo plano / otra app)
    if (Notification.permission === "granted") {
        navigator.serviceWorker.ready.then(reg => {
            reg.showNotification("✅ ¡PEDIDO LISTO!", {
                body: `El pedido de ${nombreCliente} ya está terminado.`,
                icon: "LogoBow.png",
                badge: "LogoBow.png",
                vibrate: [200, 100, 200],
                tag: 'pedido-listo',
                renotify: true
            });
        });
    }

    // 4. VIBRACIÓN
    if (navigator.vibrate) {
        navigator.vibrate([300, 100, 300]);
    }
}

// Estilos para las animaciones del cuadro verde
const styleAnim = document.createElement('style');
styleAnim.innerHTML = `
    @keyframes slideDown { from { top: -150px; opacity: 0; } to { top: 20px; opacity: 1; } }
    @keyframes slideUp { from { top: 20px; opacity: 1; } to { top: -150px; opacity: 0; } }
`;
document.head.appendChild(styleAnim);

// 5. ESCUCHA DE PEDIDOS LISTOS (Firebase)
const historialRef = query(ref(database, 'historial'), limitToLast(1));
onValue(historialRef, (snapshot) => {
    if (!historialCargado) {
        historialCargado = true; 
        return;
    }
    if (snapshot.exists()) {
        const datos = snapshot.val();
        const id = Object.keys(datos)[0];
        const nombreCliente = datos[id].cliente;
        mostrarNotificacionCompleta(nombreCliente);
    }
});

// 6. FUNCIONES GLOBALES DEL VENDEDOR
window.cambiarPaso = (paso) => {
    if (paso === 3) {
        const nombre = document.getElementById('nombre_cliente')?.value.trim();
        if (!nombre) {
            Swal.fire({
                title: "¿Ingresaste el nombre?",
                icon: "question",
                confirmButtonText: "Ir",
                buttonsStyling: false,
                customClass: {
                    popup: "aviso-nombre-popup",
                    title: "aviso-nombre-titulo",
                    icon: "aviso-nombre-icono",
                    confirmButton: "aviso-nombre-boton"
                }
            }).then(() => {
                window.cambiarPaso(1);
                document.getElementById('nombre_cliente')?.focus();
            });
            return;
        }
    }

    document.querySelectorAll('.paso').forEach(p => p.classList.remove('activo'));
    document.getElementById(`paso${paso}`).classList.add('activo');
};

window.gestionarDelivery = () => {
    const isDelivery = document.getElementById('tipo_delivery').checked;
    const seccionMonto = document.getElementById('seccion_monto_delivery');
    const inputMonto = document.getElementById('monto_delivery');
    
    if (seccionMonto) seccionMonto.style.display = isDelivery ? 'block' : 'none';
    if (!isDelivery && inputMonto) inputMonto.value = 0;
    calcular();
};

window.calcular = () => {
    let total = 0;
    for (let id in precios) {
        const input = document.getElementById(id);
        if (input) {
            const cant = parseInt(input.value) || 0;
            total += cant * precios[id];
        }
    }
    const delivInput = document.getElementById('monto_delivery');
    const deliv = delivInput ? (parseInt(delivInput.value) || 0) : 0;
    total += deliv;
    
    const totalPantalla = document.getElementById('total_pantalla');
    if (totalPantalla) totalPantalla.innerText = `Total: ${total.toLocaleString('es-PY')} Gs`;
    
    return total;
};

// ... (Tus importaciones y la lista nombresProductos corregida arriba)

window.enviarAlCocinero = () => {
    const nombreInput = document.getElementById('nombre_cliente');
    if (!nombreInput || !nombreInput.value.trim()) { 
        alert("Escriba el nombre del cliente"); 
        return; 
    }
    
    const montoTotalCalculado = calcular(); // Llama a tu función calcular

   const pedido = {
    cliente: nombreInput.value.trim(),
    productos: [], 
    productos_stats: {}, 
    observaciones: document.getElementById('observaciones')?.value.trim() || "",
    entrega: document.querySelector('input[name="entrega"]:checked')?.value || "Local",
    monto_delivery: parseInt(document.getElementById('monto_delivery')?.value) || 0,
    metodoPago: document.querySelector('input[name="pago"]:checked')?.value || "Efectivo",
    totalNum: montoTotalCalculado,
    totalStr: `${montoTotalCalculado.toLocaleString('es-PY')} Gs`,
    hora: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    // AGREGA ESTAS DOS LÍNEAS PARA EL DASHBOARD:
    fecha: new Date().toLocaleDateString('es-PY').replace(/\//g, '-'), // Formato DD-MM-YYYY
    timestamp: Date.now() 
};

    // Aquí usamos la lista nombresProductos que ya está declarada arriba del todo
    for (let id in precios) {
        const input = document.getElementById(id);
        const cant = input ? parseInt(input.value) : 0;
        if (cant > 0) {
            pedido.productos.push({
                nombre: nombresProductos[id] || id,
                cantidad: cant
            });
            pedido.productos_stats[id] = cant;
        }
    }

    if (pedido.productos.length === 0) { 
        alert("Agregue al menos un producto"); 
        return; 
    }

   // Envío a Firebase
    const nuevoPedidoRef = push(ref(database, 'pedidos'));
    set(nuevoPedidoRef, pedido)
        .then(() => {
            Swal.fire({
                title: '¡Pedido Enviado!',
                text: 'El pedido se ha enviado correctamente.',
                icon: 'success',
                confirmButtonText: 'Aceptar',
                confirmButtonColor: '#ff8c00',
                // AGREGAMOS ESTO PARA LAS ESQUINAS OVALADAS:
                customClass: {
                    popup: 'esquinas-ovaladas',
                    confirmButton: 'boton-ovalado'
                }
            }).then((res) => {
                location.reload();
            });
        })
        .catch(err => alert("Error: " + err));
};

// 7. REGISTRO DE SERVICE WORKER Y PERMISOS
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js')
            .then(reg => console.log('Service Worker del Vendedor listo'))
            .catch(err => console.log('Error al registrar SW', err));
    });
}

if ('Notification' in window) {
    Notification.requestPermission();
}
