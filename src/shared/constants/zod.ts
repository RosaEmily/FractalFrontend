export const STRING_REGEX = {
  // Básicas
  lettersOnly: /^[A-Za-zÁÉÍÓÚáéíóúÑñ]+$/,
  lettersUppercaseOnly: /^[A-ZÁÉÍÓÚÑ]+$/,
  lettersUppercaseAsciiOnly: /^[A-Z]+$/,
  numbersOnly: /^[0-9]+$/,
  numbersSpaces: /^[0-9 ]+$/,
  lettersNumbers: /^[A-Za-zÁÉÍÓÚáéíóúÑñ0-9]+$/,
  lettersSpaces: /^[A-Za-zÁÉÍÓÚáéíóúÑñ ]+$/,
  lettersNumbersSpaces: /^[A-Za-zÁÉÍÓÚáéíóúÑñ0-9 ]+$/,

  // Espacios
  noLeadingTrailingSpaces: /^(?!\s)(.*\S)?$/,
  singleSpacesOnly: /^[^\s]+(\s[^\s]+)*$/,

  // Texto
  alphaNumericWithSymbols: /^[A-Za-z0-9ÁÉÍÓÚáéíóúÑñ .,_\-@#]+$/,

  // Identificadores
  username: /^[a-zA-Z0-9._-]{3,20}$/,
  slug: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,

  // Contacto
  emailSimple: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  // Correo estricto: parte local sin puntos dobles/extremos y dominio con TLD de 2+ letras.
  emailStrict:
    /^(?!\.)(?!.*\.\.)[A-Za-z0-9._%+-]{1,64}(?<!\.)@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,}$/,
  // Teléfonos peruanos, ya sin espacios/guiones: celular 9XXXXXXXX; fijo con código de ciudad.
  mobilePe: /^(\+51)?9\d{8}$/,
  landlinePe: /^(\+51)?0?(1\d{7}|[4-8]\d\d{6})$/,
  // Enlace https con dominio real.
  urlHttps: /^https:\/\/([a-z0-9-]+\.)+[a-z]{2,}(\/\S*)?$/i,
  phoneSimple: /^[0-9+()\- ]{7,20}$/,

  // Seguridad
  passwordBasic: /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d@$!%*?&]{8,}$/,

  // Latin1
  latin1safe:
    /^[A-Za-z0-9áéíóúÁÉÍÓÚüÜñÑçÇåÅäÄöÖß¿¡?!@#$%&*+\-=_~^()[\]{}<>/|:;,.'" ]*$/,

  // Emojis
  noeEmojis: /^[^\p{Emoji_Presentation}\p{Extended_Pictographic}]*$/u,
};
