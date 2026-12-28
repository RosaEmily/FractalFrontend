const AuthPage = () => import("../pages/v7/AuthPage.vue");
const ForgotPasswordPage = () => import("../pages/v7/ForgotPasswordPage.vue");
const ResetPasswordPage = () => import("../pages/v7/ResetPasswordPage.vue");
const LayoutMain = () => import("@/modules/layouts/main.vue");
import type { RouteRecordRaw } from "vue-router";

/*
 * Dos puertas al mismo formulario.
 *
 * Panel y aula son públicos que no se cruzan: el alumno no debería leer sobre
 * bitácoras de auditoría, y el aula necesita decir que la cuenta la crea la
 * matrícula. Lo que cambia es el contenido, no la lógica de sesión, así que
 * comparten componente y se distinguen por `meta.loginVariant`.
 */
export const routesAuth: RouteRecordRaw[] = [
  {
    path: "/",
    component: LayoutMain,
    meta: {
      guestOnly: true,
    },
    children: [
      {
        path: "login",
        name: "login",
        component: AuthPage,
        meta: {
          loginVariant: "admin",
          page: {
            base: {
              title: "Acceso al panel",
            },
          },
        },
      },
      {
        path: "aula/login",
        name: "classroom-login",
        component: AuthPage,
        meta: {
          loginVariant: "classroom",
          page: {
            base: {
              title: "Aula virtual",
            },
          },
        },
      },
      {
        path: "forgot-password",
        name: "forgot-password",
        component: ForgotPasswordPage,
        meta: {
          loginVariant: "admin",
          page: { base: { title: "Recuperar contraseña" } },
        },
      },
      {
        path: "reset-password",
        name: "reset-password",
        component: ResetPasswordPage,
        meta: {
          loginVariant: "admin",
          page: { base: { title: "Nueva contraseña" } },
        },
      },
      {
        path: "aula/forgot-password",
        name: "classroom-forgot-password",
        component: ForgotPasswordPage,
        meta: {
          loginVariant: "classroom",
          page: { base: { title: "Recuperar contraseña" } },
        },
      },
      {
        path: "aula/reset-password",
        name: "classroom-reset-password",
        component: ResetPasswordPage,
        meta: {
          loginVariant: "classroom",
          page: { base: { title: "Nueva contraseña" } },
        },
      },
    ],
  },
];
