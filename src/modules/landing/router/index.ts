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
    component: () => import("../pages/v7/ProgramsPage.vue"),
  },
  {
    path: "/instructors",
    name: "instructors",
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
    meta: { page: { base: { title: "Verificar certificado" } } },
  },
  {
    path: "/contact",
    name: "contact",
    component: () => import("../pages/v7/ContactView.vue"),
  },
];
