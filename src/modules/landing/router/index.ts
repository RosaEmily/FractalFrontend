import type { RouteRecordRaw } from "vue-router";

// Diseño anterior: cada página sigue intacta en ../pages/. Para volver, cambiar
// la ruta de "../pages/v7/…" a la original (o usar el tag diseno-anterior-2026-12).
export const routesLanding: RouteRecordRaw[] = [
  {
    path: "",
    name: "home",
    component: () => import("../pages/HomeLandingView.vue"),
  },
  // Portada anterior, desactivada pero intacta (pages/HomeView.vue). Para
  // verla, descomentar; para volver a ella, ponerla en "home".
  // {
  //   path: "/inicio-anterior",
  //   name: "home-previous",
  //   component: () => import("../pages/HomeView.vue"),
  // },
  {
    path: "/programs",
    name: "programs",
    meta: {
      page: {
        base: {
          title: "Programas y cursos BIM",
          description: "Cursos y líneas de carrera en BIM, AutoCAD y Revit. Compara horarios, duración y precios y matricúlate en línea.",
        },
      },
    },
    component: () => import("../pages/v7/ProgramsPage.vue"),
  },
  {
    path: "/instructors",
    name: "instructors",
    meta: {
      page: {
        base: {
          title: "Instructores",
          description: "Conoce a los docentes de Fractal Studio: especialidad, años de experiencia y los cursos que dicta cada uno.",
        },
      },
    },
    component: () => import("../pages/v7/InstructorsView.vue"),
  },
  {
    path: "/instructors/:publicId",
    name: "instructor-detail",
    component: () => import("../pages/v7/InstructorDetailView.vue"),
  },
  {
    path: "/programs/:id",
    name: "program-detail",
    component: () => import("../pages/v7/ProgramDetailView.vue"),
  },
  {
    path: "/info/:slug",
    name: "info-page",
    component: () => import("../pages/v7/InfoPageView.vue"),
  },
  {
    path: "/libro-de-reclamaciones",
    name: "complaints-book",
    component: () => import("../pages/v7/ComplaintBookView.vue"),
    meta: {
      page: {
        base: {
          title: "Libro de reclamaciones",
          description: "Registra un reclamo o una queja. Cada hoja recibe un código y una respuesta por escrito.",
        },
      },
    },
  },
  {
    path: "/verificar/:code?",
    name: "certificate-verify",
    component: () => import("../pages/v7/CertificateVerifyView.vue"),
    meta: {
      page: {
        base: {
          title: "Verificar certificado",
          description: "Comprueba con su código o QR que un certificado de Fractal Studio es auténtico y sigue vigente.",
        },
      },
    },
  },
  {
    path: "/contact",
    name: "contact",
    meta: {
      page: {
        base: {
          title: "Contacto",
          description: "Escríbenos por WhatsApp, teléfono o formulario. Un asesor te ayuda a elegir tu programa y resolver dudas de matrícula.",
        },
      },
    },
    component: () => import("../pages/v7/ContactView.vue"),
  },
];
