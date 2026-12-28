/** Textos de cada puerta de acceso según la maqueta aprobada. */
import { LOGIN_SUPPORT_EMAIL, type LoginVariantKey } from "./login";
import type { AuthIconName } from "./icons";

export interface DoorContent {
  icon: AuthIconName;
  title: string;
  pass: string;
  headline: [string, string];
  intro: string;
  /** Rótulos de las cuatro plantas del edificio. */
  levels: [string, string, string, string];
  emailLabel: string;
  emailPlaceholder: string;
  formIntro: string;
  cta: string;
  helpTitle: string;
  helpTile: [string, string];
  help: { icon: AuthIconName; title: string; text: string }[];
  helpAction: { label: string; note?: string };
  wrongDoorCta: string;
}

const SESSIONS = {
  icon: "dev" as const,
  title: "Sesiones limitadas",
  text: "Puedes tener abiertas solo algunas a la vez. Al llegar al límite, cierra una desde otro dispositivo.",
};

export const DOORS: Record<LoginVariantKey, DoorContent> = {
  classroom: {
    icon: "school",
    title: "Ingresa a tu aula",
    pass: "Pase de aula",
    headline: ["Sigue construyendo", "tu perfil BIM"],
    intro: "Tus clases en vivo, tu asistencia, tus notas y tus certificados verificables, siempre a mano.",
    levels: ["Clases en vivo", "Asistencia", "Notas", "Certificados"],
    emailLabel: "Correo electrónico",
    emailPlaceholder: "nombre@correo.com",
    formIntro: "Usa el correo y la contraseña de tu cuenta Fractal.",
    cta: "Ingresar al aula",
    helpTitle: "¿Aún no tienes acceso?",
    helpTile: ["No tengo cuenta", "Cómo se consigue"],
    help: [
      { icon: "school", title: "Se crea con tu matrícula", text: "Administración abre tu cuenta al matricularte. No necesitas registrarte." },
      { icon: "mail", title: "Los datos llegan a tu correo", text: "Si eres estudiante, los recibes al confirmarse el pago." },
      SESSIONS,
    ],
    helpAction: { label: "Ver programas" },
    wrongDoorCta: "Ingresar por el panel administrativo",
  },
  admin: {
    icon: "shield",
    title: "Panel administrativo",
    pass: "Pase de personal",
    headline: ["El centro completo,", "bajo control"],
    intro: "Programas, matrículas, grupos, notas y certificados de Fractal Studio en un solo panel.",
    levels: ["Matrículas", "Grupos", "Notas", "Certificados"],
    emailLabel: "Correo institucional",
    emailPlaceholder: "nombre@proyectofractal.com",
    formIntro: "Acceso exclusivo para personal autorizado.",
    cta: "Ingresar al panel",
    helpTitle: "¿Problemas para entrar?",
    helpTile: ["No puedo entrar", "Cuentas del personal y soporte TI"],
    help: [
      { icon: "shield", title: "La cuenta la asigna administración", text: "El personal no se registra: recibe su cuenta institucional." },
      SESSIONS,
      { icon: "mail", title: "Si sigues sin poder entrar", text: "Escribe a TI y cuenta qué mensaje te aparece." },
    ],
    helpAction: { label: "Escribir a soporte TI", note: LOGIN_SUPPORT_EMAIL },
    wrongDoorCta: "Ingresar por el aula virtual",
  },
};

export const CLASSROOM_ROLE_CARDS: Record<string, { label: string; text: string; icon: AuthIconName }> = {
  COORDINATOR: { label: "Coordinación académica", text: "Grupos, cupos y cierres pendientes", icon: "spark" },
  TEACHER: { label: "Docente", text: "Sesiones, asistencia y registro de notas", icon: "case" },
  STUDENT: { label: "Estudiante", text: "Mis cursos, clases, notas y certificados", icon: "school" },
};
