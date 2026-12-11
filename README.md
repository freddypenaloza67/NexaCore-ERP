# NexaCore-ERP

Sistema integral de **Punto de Venta (POS), Inventario, Compras con Inteligencia Artificial, Ventas, Contabilidad y Reportes Fiscales SENIAT**, diseñado para comercios y empresas en Venezuela con soporte bimoneda (**USD / Bs.**) y sincronización automática con la tasa oficial del **Banco Central de Venezuela (BCV)**.

---

## Características Principales

### 1. Punto de Venta (POS) — Pantalla de Inicio
El sistema inicia directamente en el módulo de caja para agilizar la atención al cliente:
- **Búsqueda instantánea y lector de códigos:** Escanea códigos de barras, busca por SKU o nombre del producto y agrega líneas con `Enter`.
- **Atajos de teclado operativos:**
  - `F2` — Catálogo completo de productos con filtro por categoría.
  - `F3` — Consulta y asignación de límite de crédito del cliente.
  - `F4` — Modificar / multiplicar cantidad del ítem seleccionado.
  - `F6` — Reintegro rápido (`-1` unidad al ítem seleccionado).
  - `F7` — Poner ticket en espera o recuperar tickets guardados.
  - `F8` — Totalizar y cobrar (Efectivo Bs., Efectivo USD, Pago Móvil, Punto de Venta, Zelle o Crédito).
  - `F9` — Calculadora rápida integrada (disponible en todo el sistema).
  - `F12` — Directorio y creación rápida de clientes.
  - `Esc` — Cerrar cualquier modal abierto.
- **Gestión de caja:** Emisión e impresión de **Corte X**, **Corte Z**, **Último Ticket** y generación de **Habladores de Anaquel** con precios en USD y Bs.

### 2. Registro de Compras con Lectura Inteligente por IA (Imagen y PDF)
Carga facturas de proveedores subiendo o arrastrando una foto (`PNG`, `JPG`, `WEBP`, `HEIC`) o un documento `PDF` para prellenar automáticamente la compra:
- **Extracción fiscal automática:** Detecta razón social, RIF, dirección, teléfono, Nº de factura, Nº de control SENIAT, fecha, moneda original (`USD` o `Bs.`), tasa impresa y alícuotas de IVA (`16%`, `8%`, `Exento`).
- **Identificación de presentaciones y costo unitario:** Reconoce si cada línea viene facturada por `unidad`, `kg`, `display`, `caja`, `bulto`, `paquete`, `litro`, `docena` o `servicio`, junto con las unidades por empaque, para calcular el **costo real por unidad** y sumar el stock correcto al inventario.
- **SKU preestablecido único y código de barras:** Asigna un número de `SKU` irrepetible (`SKU-00001`, `SKU-00002`, ...) antes de la descripción de cada artículo, editable para reemplazarlo por el código de barras del fabricante si existe.
- **Edición ágil de precio de venta y margen `%`:** Permite editar directamente el **Precio de Venta por Unidad ($)** o introducir el **porcentaje de ganancia (`%`) sobre el costo unitario** justo debajo, recalculando ambos valores de forma bidireccional.
- **Registro automático de proveedores:** Si el proveedor detectado por la IA no existe aún, puede revisarse en línea y registrarse automáticamente al confirmar la factura (o crearse al vuelo con el botón `+ Nuevo`).
- **Señal audible de finalización:** Emite un aviso sonoro al terminar el análisis de la factura (y un tono de alerta ante errores o duplicados).
- **Protección contra facturas duplicadas:** Verifica el número de factura y número de control contra el histórico registrado; si ya existe, muestra una alerta visible con fecha y proveedor original, bloquea el ingreso al inventario e impide cargarla nuevamente.

### 3. Ventas, Inventario y Proveedores/Clientes
- **Inventario centralizado:** Control de existencias reales, costo promedio/unitario, precios en USD y Bs., alícuotas de IVA, SKU/código de barras y alertas visuales de stock bajo.
- **Facturación de ventas y cuentas por cobrar:** Registro de facturas, notas de débito/crédito, retenciones de IVA/ISLR y seguimiento de límites y días de crédito.
- **Proveedores y compras:** Control de cuentas por pagar, retenciones aplicadas y sincronización directa con inventario y contabilidad.

### 4. Contabilidad y Libros Fiscales SENIAT
- **Asientos contables automáticos:** Generación automática de comprobantes al registrar compras, ventas, ventas POS o cierres Z.
- **Plan de cuentas y Libro Diario:** Gestión de cuentas contables, asientos manuales/contabilizados, Balance de Comprobación en USD/Bs. y cierre de períodos fiscales con traslado de saldos.
- **Reportes Fiscales SENIAT:**
  - **Libro de Compras** y **Libro de Ventas** filtrables por período fiscal y listos para imprimir.
  - **Archivo TXT de Retenciones de IVA** listo para declaración en el portal SENIAT.

### 5. Experiencia de Usuario y Moneda
- **Tasa BCV Automática:** Sincronización automática con la tasa oficial del BCV al iniciar, con opción de actualización manual o recálculo al instante desde la barra superior.
- **Navegación optimizada:** Menú lateral colapsable automáticamente al elegir un módulo y desplegable al pasar el cursor sobre los iconos.
- **Tema Claro / Oscuro:** Alternancia instantánea entre modo claro y oscuro con persistencia de preferencia.

---

## Stack Tecnológico

| Capa | Tecnologías |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons |
| **Backend** | Node.js, Express 5 (`server.ts`), `tsx` |
| **Inteligencia Artificial** | `@google/genai` (análisis estructurado de imágenes y PDF de facturas en `/api/purchases/parse-invoice`) |
| **Tasa BCV** | Consulta en tiempo real vía API pública oficial (`ve.dolarapi.com`) con respaldo manual |
| **Persistencia** | Almacenamiento local del navegador (`localStorage`) para operación inmediata sin configuración de base de datos |
| **Calidad de Código** | TypeScript strict build (`tsc -b`) + `oxlint` |

---

## Estructura del Proyecto

```text
NexaCore-ERP/
├── index.html                  # Punto de entrada HTML y metadatos
├── metadata.json               # Identidad y capacidades del sistema
├── package.json                # Dependencias y scripts de ejecución
├── server.ts                   # Servidor Express (API de lectura IA + Vite middleware / build)
├── .env.example                # Plantilla de variables de entorno
└── src/
    ├── App.tsx                 # Enrutador de vistas principal (inicia en POS)
    ├── AppContext.tsx          # Estado global, lógica contable, inventario y validaciones
    ├── types.ts                # Definiciones de tipos TypeScript del ERP
    ├── index.css               # Estilos globales y tokens de tema claro/oscuro
    ├── components/             # Modales y componentes transversales
    │   ├── Header.tsx          # Barra superior (empresa, tasa BCV, calculadora F9, tema)
    │   ├── Sidebar.tsx         # Menú lateral colapsable inteligente
    │   ├── PurchaseModal.tsx   # Modal de compras + carga IA + validación de duplicados
    │   ├── SalesModal.tsx      # Modal de facturación de ventas
    │   ├── ProductModal.tsx    # Ficha de producto con SKU único / código de barras
    │   ├── SupplierModal.tsx   # Gestión de proveedores
    │   ├── ClientModal.tsx     # Gestión de clientes
    │   ├── AccountModal.tsx    # Plan de cuentas contables
    │   ├── JournalEntryModal.tsx # Asientos de diario
    │   ├── CompanyModal.tsx    # Datos fiscales de la empresa
    │   ├── CalculatorModal.tsx # Calculadora bimoneda [F9]
    │   └── ThemeToggle.tsx     # Selector de tema claro/oscuro
    ├── modules/                # Módulos principales del ERP
    │   ├── POS.tsx             # Punto de Venta (Caja, Cortes X/Z, Habladores)
    │   ├── Dashboard.tsx       # Indicadores generales y resumen financiero
    │   ├── Sales.tsx           # Gestión de ventas y clientes
    │   ├── Purchases.tsx       # Registro de compras y proveedores
    │   ├── Inventory.tsx       # Catálogo y movimientos de stock
    │   ├── Accounting.tsx      # Plan de cuentas, libro diario y cierre fiscal
    │   ├── Reports.tsx         # Libros SENIAT y exportación TXT de retenciones
    │   └── Configuration.tsx   # Empresa, alícuotas IVA, tasa BCV y períodos
    └── utils/
        ├── bcvRate.ts          # Cliente para obtener tasa oficial BCV
        ├── formatters.ts       # Formateo monetario (USD/Bs.) y redondeo seguro
        ├── sku.ts              # Generador secuencial irrepetible de SKUs
        ├── sound.ts            # Señales audibles vía Web Audio API
        └── theme.ts            # Persistencia de tema claro/oscuro
```

---

## Requisitos Previos

- **Node.js** `v20` o superior
- **npm** (o `bun`)
- Una clave de API de Google Gemini (`GEMINI_API_KEY`) para habilitar la lectura automática de facturas con IA.

---

## Configuración e Instalación

1. **Clonar el repositorio e instalar dependencias:**
   ```bash
   npm install
   ```

2. **Configurar variables de entorno:**
   Copia `.env.example` a `.env` (o configura el secreto en tu plataforma de despliegue) y asigna tu clave de Gemini:
   ```env
   GEMINI_API_KEY=tu_clave_de_gemini_aqui
   ```
   > **Nota de seguridad:** La clave `GEMINI_API_KEY` se utiliza únicamente en el servidor (`server.ts`) y nunca se expone al navegador.

---

## Scripts Disponibles

| Comando | Descripción |
| :--- | :--- |
| `npm run dev` | Inicia el servidor Express + Vite en modo desarrollo en el puerto `3000`. |
| `npm run build` | Compila TypeScript (`tsc -b`) y genera el bundle optimizado de producción en `dist/`. |
| `npm run start` | Ejecuta el servidor Express sirviendo la aplicación compilada en producción. |
| `npm run lint` | Ejecuta `oxlint` sobre el código fuente para validar reglas de sintaxis y hooks. |

### Flujo recomendado para desarrollo
```bash
npm run dev
```
La aplicación estará disponible en `http://localhost:3000`.

### Flujo recomendado para producción
```bash
npm run build
NODE_ENV=production npm run start
```

---

## API del Servidor

### `POST /api/purchases/parse-invoice`
Procesa una imagen o PDF codificado en Base64 mediante Gemini y devuelve un JSON estructurado con datos fiscales del proveedor, moneda, líneas de detalle, presentación (`packageType`), unidades por empaque (`unitsPerPackage`), código de barras y alícuotas de IVA. Incluye reintentos automáticos y respaldo entre modelos ante saturación temporal (`503`).

**Cuerpo esperado (`application/json`):**
```json
{
  "fileBase64": "data:image/jpeg;base64,...",
  "mimeType": "image/jpeg",
  "exchangeRate": 938.4
}
```

**Formatos soportados:** `image/png`, `image/jpeg`, `image/webp`, `image/heic`, `image/heif`, `application/pdf`.

---

## Almacenamiento y Datos

- Toda la información operativa (productos, inventario, clientes, proveedores, compras, ventas, tickets POS, cortes X/Z, cuentas y asientos contables) se guarda en tiempo real en el `localStorage` del navegador.
- El contador secuencial de SKUs (`nexacore_last_sku_seq`) garantiza códigos únicos que no se repiten incluso al crear o eliminar artículos.
- Si deseas reiniciar la aplicación a un estado limpio de demostración, basta con limpiar los datos del sitio (`localStorage`) desde las herramientas de desarrollo del navegador.

---

## Licencia

Proyecto privado — **NexaCore-ERP**.
