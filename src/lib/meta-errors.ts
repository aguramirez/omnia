export type PlatformErrorCode =
  | 'WINDOW_EXPIRED'
  | 'TOKEN_EXPIRED'
  | 'PERMISSION_DENIED'
  | 'RECIPIENT_UNAVAILABLE'
  | 'TEST_RECIPIENT_RESTRICTED'
  | 'RATE_LIMITED'
  | 'INVALID_RECIPIENT'
  | 'PLATFORM_ERROR';

export class PlatformSendError extends Error {
  public readonly httpStatus: number;
  public readonly errorCode: PlatformErrorCode;
  public readonly userTitle: string;
  public readonly userMessage: string;
  public readonly channel: 'WHATSAPP' | 'INSTAGRAM' | 'TIKTOK';
  public readonly metaCode?: number;
  public readonly metaSubcode?: number;
  public readonly rawMessage?: string;

  constructor(params: {
    httpStatus: number;
    errorCode: PlatformErrorCode;
    userTitle: string;
    userMessage: string;
    channel: 'WHATSAPP' | 'INSTAGRAM' | 'TIKTOK';
    metaCode?: number;
    metaSubcode?: number;
    rawMessage?: string;
  }) {
    super(params.userMessage);
    this.name = 'PlatformSendError';
    this.httpStatus = params.httpStatus;
    this.errorCode = params.errorCode;
    this.userTitle = params.userTitle;
    this.userMessage = params.userMessage;
    this.channel = params.channel;
    this.metaCode = params.metaCode;
    this.metaSubcode = params.metaSubcode;
    this.rawMessage = params.rawMessage;
  }
}

/**
 * Traduce los errores crudos de Meta Graph API (Instagram & WhatsApp Cloud API)
 * a mensajes claros en español con el código HTTP adecuado (422, 401, 403, 429)
 * evitando que reglas de negocio de Meta aparezcan como HTTP 500.
 */
export function parseMetaApiError(
  data: any,
  channel: 'WHATSAPP' | 'INSTAGRAM'
): PlatformSendError {
  const err = data?.error || {};
  const code: number | undefined = err.code;
  const subcode: number | undefined = err.error_subcode;
  const rawMessage: string = err.message || 'Error desconocido en Meta API';
  const msgLower = rawMessage.toLowerCase();

  // 1. Ventana de conversación de 24 horas vencida
  if (
    subcode === 2018278 ||
    subcode === 2534022 ||
    code === 131047 ||
    (code === 10 && (msgLower.includes('window') || msgLower.includes('24') || msgLower.includes('allowed'))) ||
    msgLower.includes('outside of allowed window') ||
    msgLower.includes('re-engagement') ||
    msgLower.includes('24 hours') ||
    msgLower.includes('24 horas')
  ) {
    const channelHint =
      channel === 'INSTAGRAM'
        ? 'Instagram solo permite responder por DM dentro de las 24 horas posteriores al último mensaje del contacto. Cuando el usuario vuelva a escribirte o comentar, la ventana se reabrirá automáticamente.'
        : 'WhatsApp Cloud API solo permite mensajes de texto libre dentro de las 24 horas posteriores al último mensaje del cliente. Pasado ese plazo, debes iniciar contacto usando una Plantilla Aprobada desde "Envíos Masivos".';

    return new PlatformSendError({
      httpStatus: 422,
      errorCode: 'WINDOW_EXPIRED',
      userTitle: 'Ventana de 24 horas vencida',
      userMessage: channelHint,
      channel,
      metaCode: code,
      metaSubcode: subcode,
      rawMessage,
    });
  }

  // 2. Token expirado, revocado o cuenta desconectada
  if (
    code === 190 ||
    subcode === 463 ||
    subcode === 467 ||
    msgLower.includes('access token') ||
    msgLower.includes('session has expired') ||
    msgLower.includes('error validating access token')
  ) {
    return new PlatformSendError({
      httpStatus: 401,
      errorCode: 'TOKEN_EXPIRED',
      userTitle: `Conexión de ${channel === 'INSTAGRAM' ? 'Instagram' : 'WhatsApp'} expirada`,
      userMessage: `El token de acceso de ${
        channel === 'INSTAGRAM' ? 'Instagram' : 'WhatsApp'
      } venció o fue revocado en Meta. Ve a "Conectar Canales" para reconectar tu cuenta en 1 clic.`,
      channel,
      metaCode: code,
      metaSubcode: subcode,
      rawMessage,
    });
  }

  // 3. Número no habilitado en lista de prueba de WhatsApp (Sandbox)
  if (code === 131030 || msgLower.includes('not in allowed list')) {
    return new PlatformSendError({
      httpStatus: 422,
      errorCode: 'TEST_RECIPIENT_RESTRICTED',
      userTitle: 'Número no autorizado en modo prueba',
      userMessage:
        'Tu cuenta de WhatsApp Cloud API está en modo prueba y este número no figura en la lista de destinatarios permitidos en Meta Developers.',
      channel,
      metaCode: code,
      metaSubcode: subcode,
      rawMessage,
    });
  }

  // 4. Usuario no disponible / bloqueó mensajes / cuenta privada
  if (
    code === 551 ||
    code === 131026 ||
    subcode === 1545041 ||
    msgLower.includes("isn't available") ||
    msgLower.includes('cannot receive')
  ) {
    return new PlatformSendError({
      httpStatus: 422,
      errorCode: 'RECIPIENT_UNAVAILABLE',
      userTitle: 'Destinatario no disponible',
      userMessage:
        channel === 'INSTAGRAM'
          ? 'Este usuario de Instagram no puede recibir mensajes en este momento (puede haber desactivado mensajes de cuentas comerciales o restringido el chat).'
          : 'Este número no pudo recibir el mensaje en WhatsApp (puede no tener WhatsApp activo o haber bloqueado mensajes comerciales).',
      channel,
      metaCode: code,
      metaSubcode: subcode,
      rawMessage,
    });
  }

  // 5. Permisos insuficientes en Meta
  if (
    code === 200 ||
    code === 3 ||
    subcode === 33 ||
    msgLower.includes('permission') ||
    msgLower.includes('capability')
  ) {
    return new PlatformSendError({
      httpStatus: 403,
      errorCode: 'PERMISSION_DENIED',
      userTitle: 'Permiso requerido en Meta',
      userMessage: `Tu app de Meta no tiene el permiso necesario habilitado para esta acción en ${
        channel === 'INSTAGRAM' ? 'Instagram' : 'WhatsApp'
      }. Verificá los permisos de la app en Meta Developers.`,
      channel,
      metaCode: code,
      metaSubcode: subcode,
      rawMessage,
    });
  }

  // 6. Rate Limit / Exceso de solicitudes
  if (code === 4 || code === 17 || code === 613 || code === 80007 || msgLower.includes('rate limit')) {
    return new PlatformSendError({
      httpStatus: 429,
      errorCode: 'RATE_LIMITED',
      userTitle: 'Límite temporal de envíos alcanzado',
      userMessage:
        'Meta limitó temporalmente los envíos por alta frecuencia. Esperá unos minutos e intentá enviar el mensaje nuevamente.',
      channel,
      metaCode: code,
      metaSubcode: subcode,
      rawMessage,
    });
  }

  // 7. Destinatario inválido (IGSID o teléfono mal formado)
  if (code === 100 && (msgLower.includes('recipient') || msgLower.includes('matching user'))) {
    return new PlatformSendError({
      httpStatus: 400,
      errorCode: 'INVALID_RECIPIENT',
      userTitle: 'Identificador de destinatario inválido',
      userMessage:
        'No se encontró el destinatario en la red social. Asegurate de que el contacto haya iniciado conversación previamente.',
      channel,
      metaCode: code,
      metaSubcode: subcode,
      rawMessage,
    });
  }

  // Fallback estructurado
  return new PlatformSendError({
    httpStatus: 502,
    errorCode: 'PLATFORM_ERROR',
    userTitle: `Error de ${channel === 'INSTAGRAM' ? 'Instagram' : 'WhatsApp'} (Meta API)`,
    userMessage: `Meta rechazó el envío del mensaje: ${rawMessage}`,
    channel,
    metaCode: code,
    metaSubcode: subcode,
    rawMessage,
  });
}
