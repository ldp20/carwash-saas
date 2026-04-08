/**
 * SIFEN Paraguay — builder de payload para Factura Electrónica (FE)
 * Middleware: ekuatia (api-ekuatia.neosystem.com.py)
 *
 * Estructura basada en los payloads oficiales de ekuatia.
 * El timbrado, establecimiento y numeración los maneja ekuatia internamente
 * según la configuración del tenant en su dashboard — NO van en el payload.
 *
 * En PROD solo está habilitado el endpoint lote (async):
 *   POST /api/sifen/de/lote  →  { documentos: [...] }
 */

export type SifenReceptor =
  | {
      naturalezaReceptor: 1; // Contribuyente (tiene RUC)
      tipoContribuyenteReceptor: 1 | 2; // 1=Física, 2=Jurídica
      rucReceptor: string;
      dvReceptor: string;
      tipoDocumentoReceptor: null;
      numeroDocumentoReceptor: null;
      nombreReceptor: string;
      telefonoReceptor?: string | null;
      emailReceptor?: string | null;
    }
  | {
      naturalezaReceptor: 2; // No contribuyente (sin RUC)
      tipoContribuyenteReceptor: null;
      rucReceptor: null;
      dvReceptor: null;
      tipoDocumentoReceptor: 1 | 2 | 3 | 4 | 5; // 1=CI PY, 5=Innominado
      numeroDocumentoReceptor: string;
      nombreReceptor: string;
      telefonoReceptor?: string | null;
      emailReceptor?: string | null;
    };

type SifenItemInput = {
  descripcion: string;
  precio: number;   // precio unitario con IVA 10% incluido, en Gs
  cantidad?: number;
  codigo?: string;
};

const TIPO_PAGO: Record<string, number> = {
  cash:     1, // Efectivo
  card:     4, // Tarjeta de crédito/débito
  transfer: 6, // Transferencia bancaria
};

/**
 * Construye el documento FE para incluir dentro de { documentos: [...] }.
 * Precios en Gs con IVA 10% incluido.
 *
 * Para enviar: POST /api/sifen/de/lote con body { documentos: [buildFEDocument(...)] }
 */
export function buildFEDocument(params: {
  receptor: SifenReceptor;
  items: SifenItemInput[];
  totalGs: number;       // total con IVA incluido, ya con descuento aplicado
  paymentMethod: string;
}) {
  const { receptor, items, totalGs, paymentMethod } = params;

  const tipoPago = TIPO_PAGO[paymentMethod] ?? 1;

  const sifenItems = items.map((item, idx) => ({
    codigo:          item.codigo ?? `ITEM${String(idx + 1).padStart(3, "0")}`,
    descripcion:     item.descripcion.toUpperCase(),
    cantidad:        item.cantidad ?? 1,
    precioUnitarioGs: Math.round(item.precio),
    tasaIva:         10,
    unidadMedida:    77,  // Servicio
    afectacionIva:   1,   // Gravado IVA 10%
    proporcionIva:   null,
    descuentoItemGs: 0,
    anticipoUnitarioGs: 0,
  }));

  return {
    // Receptor
    naturalezaReceptor:        receptor.naturalezaReceptor,
    tipoContribuyenteReceptor: receptor.tipoContribuyenteReceptor,
    rucReceptor:               receptor.naturalezaReceptor === 1 ? receptor.rucReceptor : null,
    dvReceptor:                receptor.naturalezaReceptor === 1 ? receptor.dvReceptor  : null,
    tipoDocumentoReceptor:     receptor.naturalezaReceptor === 2 ? receptor.tipoDocumentoReceptor    : null,
    numeroDocumentoReceptor:   receptor.naturalezaReceptor === 2 ? receptor.numeroDocumentoReceptor  : null,
    nombreReceptor:            receptor.nombreReceptor,
    telefonoReceptor:          receptor.telefonoReceptor ?? null,
    emailReceptor:             receptor.emailReceptor ?? null,

    // Operación
    tipoTransaccion:   1,  // Venta de bienes/servicios
    indicadorPresencia: 1, // Presencial (cliente en el local)
    monedaOperacion:   "PYG",
    condicionTipoCambio: null,
    tipoCambio:        null,

    // Condición de pago — contado
    condicionOperacion: 1,
    pagosContado: [
      {
        tipoPago: tipoPago,
        montoGs:  Math.round(totalGs),
      },
    ],
    condicionCredito:  null,
    plazoCredito:      null,
    cantidadCuotas:    null,
    montoEntregaGs:    null,
    cuotasCredito:     [],

    // Items
    items: sifenItems,
  };
}

/**
 * Construye el body completo para POST /api/sifen/de/lote
 */
export function buildLotePayload(documento: ReturnType<typeof buildFEDocument>) {
  return { documentos: [documento] };
}
