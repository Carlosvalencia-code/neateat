/**
 * Configuración centralizada de marca visible.
 *
 * IMPORTANTE:
 * - "KuskaPlan" es únicamente un nombre de trabajo provisional para el piloto.
 * - No se afirma disponibilidad ni registro en INDECOPI, dominios, redes o tiendas.
 * - Nunca acoplar `displayName` a nombres de tablas, IDs internos, rutas de API o eventos.
 */
export interface BrandConfig {
  /** Identificador técnico interno estable e independiente de la marca comercial */
  readonly internalAppId: 'meal-planner-pe';
  /** Nombre visible provisional en UI y exportaciones de texto */
  readonly displayName: string;
  /** Etiqueta de etapa visible al usuario */
  readonly stageBadge: string;
  /** Subtítulo funcional */
  readonly tagline: string;
  /** Aviso obligatorio sobre carácter referencial y no clínico */
  readonly referentialDisclaimer: string;
}

export const BRAND_CONFIG: BrandConfig = Object.freeze({
  internalAppId: 'meal-planner-pe',
  displayName: 'KuskaPlan',
  stageBadge: 'Piloto Perú',
  tagline: 'Planificador semanal de comidas, despensa y compras en soles',
  referentialDisclaimer:
    'MVP educativo en validación: precios y valores nutricionales son referenciales y no constituyen diagnóstico ni prescripción médica.',
});
