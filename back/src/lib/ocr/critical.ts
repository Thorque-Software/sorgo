import type { DocumentType } from "./schema";

// Campos que habilitan o bloquean un viaje. El motor OCR los usa para bajar
// la confianza y marcar revisión cuando no se pudieron leer; la validación
// documental usa la misma lista para explicar el semáforo.
export const criticalFields: Partial<Record<DocumentType, string[]>> = {
    dni: ["numero_dni", "apellido", "nombre", "fecha_vencimiento"],
    licencia: [
        "numero_licencia",
        "apellido",
        "nombre",
        "clase",
        "fecha_vencimiento"
    ],
    cedula_verde: ["dominio", "chasis", "titular", "documento_titular"],
    seguro: ["dominio", "polizas", "fecha_vencimiento", "chasis"],
    vtv: ["dominio", "fecha_vencimiento", "resultado"],
    cpe: [
        "numero_cpe",
        "ctg",
        "fecha_vencimiento",
        "dominio_chasis",
        "dominio_acoplado",
        "chofer",
        "cuit_chofer",
        "cuit_transportista",
        "planta_codigo",
        "numero_turno"
    ],
    cupo: [
        "codigo",
        "fecha",
        "planta_codigo",
        "dominio_chasis",
        "dominio_acoplado"
    ]
};

// Campos que el documento trae impresos en su formato habitual. Si faltan,
// el motor los marca como no leídos: puede ser una zona tapada, una foto
// borrosa o una omisión del modelo. Los campos realmente opcionales (fecha de
// vencimiento del DNI, acoplado en un rígido, arribo/descarga de la CPE) no
// están en esta lista.
export const expectedFields: Partial<Record<DocumentType, string[]>> = {
    dni: [
        "numero_dni",
        "apellido",
        "nombre",
        "sexo",
        "nacionalidad",
        "ejemplar",
        "fecha_nacimiento",
        "fecha_emision",
        "tramite_numero",
        "of_identificacion"
    ],
    licencia: [
        "numero_licencia",
        "nombre",
        "apellido",
        "direccion",
        "localidad",
        "clase",
        "fecha_nacimiento",
        "fecha_otorgamiento",
        "fecha_vencimiento"
    ],
    cedula_verde: [
        "numero_cedula",
        "dominio",
        "marca",
        "modelo",
        "tipo",
        "uso",
        "chasis",
        "motor",
        "condicion",
        "titular",
        "documento_titular"
    ],
    seguro: [
        "dominio",
        "polizas",
        "fecha_inicio",
        "fecha_vencimiento",
        "compania",
        "asegurado",
        "marca",
        "modelo",
        "motor",
        "chasis"
    ],
    vtv: [
        "dominio",
        "chasis",
        "numero_certificado",
        "fecha_inspeccion",
        "fecha_vencimiento",
        "planta",
        "tipo_vehiculo",
        "resultado"
    ],
    cpe: [
        "numero_cpe",
        "ctg",
        "fecha_emision",
        "fecha_vencimiento",
        "titular_carta_de_porte",
        "remitente_comercial_productor",
        "destinatario",
        "destino",
        "planta_codigo",
        "planta_direccion",
        "localidad_destino",
        "provincia_destino",
        "empresa_transportista",
        "cuit_transportista",
        "chofer",
        "cuit_chofer",
        "dominio_chasis",
        "grano_especie",
        "tipo_grano",
        "campania",
        "peso_bruto_kg",
        "peso_tara_kg",
        "peso_neto_kg",
        "procedencia_localidad",
        "procedencia_provincia",
        "renspa",
        "fecha_partida",
        "km_a_recorrer",
        "tarifa",
        "numero_turno",
        "declaracion_fumigacion"
    ],
    cupo: [
        "codigo",
        "fecha",
        "banda_horaria",
        "planta_codigo",
        "localidad",
        "provincia",
        "cuit_transportista",
        "empresa_transportista",
        "chofer",
        "dni_chofer",
        "dominio_chasis",
        "producto",
        "campania",
        "numero_cpe",
        "ctg",
        "fecha_vencimiento_cpe",
        "estado"
    ]
};
