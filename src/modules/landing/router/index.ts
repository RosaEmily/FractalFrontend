import type { RouteRecordRaw } from "vue-router";

export const routesLanding: RouteRecordRaw[] = [
  {
    path: "",
    name: "home",
    component: () => import("../pages/HomeLandingView.vue"),
  },
  {
    // Portada anterior, intacta: para volver a ella basta intercambiar los componentes.
    path: "/inicio-anterior",
    name: "home-previous",
    component: () => import("../pages/HomeView.vue"),
  },
  {
    path: "/programs",
    name: "programs",
    component: () => import("../pages/ProgramsView.vue"),
  },
  {
    path: "/instructors",
    name: "instructors",
    component: () => import("../pages/InstructorsView.vue"),
  },
  {
    path: "/instructors/:publicId",
    name: "instructor-detail",
    component: () => import("../pages/InstructorDetailView.vue"),
  },
  {
    path: "/programs/:id",
    name: "program-detail",
    component: () => import("../pages/ProgramDetailView.vue"),
  },
  {
    path: "/info/:slug",
    name: "info-page",
    component: () => import("../pages/InfoPageView.vue"),
  },
  {
    path: "/libro-de-reclamaciones",
    name: "complaints-book",
    component: () => import("../pages/ComplaintBookView.vue"),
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
    component: () => import("../pages/CertificateVerifyView.vue"),
    meta: { page: { base: { title: "Verificar certificado" } } },
  },
  {
    path: "/contact",
    name: "contact",
    component: () => import("../pages/ContactView.vue"),
  },
];
