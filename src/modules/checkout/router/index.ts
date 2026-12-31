import type { RouteRecordRaw } from "vue-router";

/*
 * Checkout: quinto módulo raíz, junto a landing, auth, admin y classroom.
 *
 * El carrito es público —se puede armar sin cuenta—, pero desde la cuenta
 * hacia adelante hace falta sesión de AULA: la matrícula se crea contra
 * la ficha de estudiante del token. Por eso `meta.roles` es STUDENT y no ADMIN:
 * un administrador no tiene ficha y no puede comprarse un programa.
 */
export const routesCheckout: RouteRecordRaw[] = [
  {
    path: "/checkout",
    children: [
      {
        path: "",
        name: "checkout-cart",
        component: () => import("../pages/v7/CartPage.vue"),
        meta: { page: { base: { title: "Carrito" } } },
      },
      {
        path: "cuenta",
        name: "checkout-auth",
        component: () => import("../pages/v7/AccountPage.vue"),
        meta: { page: { base: { title: "Cuenta · Checkout" } } },
      },
      {
        // El antiguo paso "Datos" solo mostraba nombre y correo (ya visibles en la
        // cabecera): se quitó. La ruta queda para enlaces o `redirect` viejos.
        path: "datos",
        redirect: { name: "checkout-method" },
      },
      {
        path: "pago",
        name: "checkout-method",
        component: () => import("../pages/v7/MethodPage.vue"),
        meta: {
          auth: true,
          roles: ["STUDENT"],
          page: { base: { title: "Pago · Checkout" } },
        },
      },
      {
        /*
         * El cobro por método: tarjeta, QR de billetera o pasarela externa. Es
         * pantalla propia y no un paso más de la barra porque comparte
         * indicador con "Pago" — el usuario no avanzó, solo eligió cómo.
         */
        path: "pagar",
        name: "checkout-pay",
        component: () => import("../pages/v7/PayPage.vue"),
        meta: {
          auth: true,
          roles: ["STUDENT"],
          page: { base: { title: "Pagar · Checkout" } },
        },
      },
      {
        path: "rechazado",
        name: "checkout-rejected",
        component: () => import("../pages/v7/RejectedPage.vue"),
        meta: {
          auth: true,
          roles: ["STUDENT"],
          page: { base: { title: "Pago no completado" } },
        },
      },
      {
        path: "confirmacion",
        name: "checkout-success",
        component: () => import("../pages/v7/SuccessPage.vue"),
        meta: {
          auth: true,
          roles: ["STUDENT"],
          page: { base: { title: "Matrícula registrada" } },
        },
      },
    ],
  },
];
