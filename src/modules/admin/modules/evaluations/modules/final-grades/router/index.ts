const ListPage = () => import("../pages/list.vue");

import type { RouteRecordRaw } from "vue-router";

const TitleBase = "Evaluaciones | Notas finales |";

/** Solo lectura: la nota final la calcula el cierre de acta, no se registra a mano. */
export const routesFinalGrades: RouteRecordRaw[] = [
  {
    path: "final-grades",
    name: "finalGrades",
    children: [
      {
        path: "",
        name: "finalGrades.list",
        component: ListPage,
        meta: { page: { base: { title: `${TitleBase} Lista` } } },
      },
    ],
  },
];
