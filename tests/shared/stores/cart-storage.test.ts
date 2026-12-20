import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { useCartStore } from "@/modules/checkout/stores/useCartStore";
import { wipeCartStorage } from "@/shared/utils/cart-storage";
import { CART_STORAGE_KEY, CART_TTL_MS } from "@/shared/constants/cart";

vi.mock("@/modules/checkout/services/checkout.service", () => ({
  checkoutService: { validate: vi.fn() },
}));

const seed = (ids: number[], savedAt = Date.now()) =>
  sessionStorage.setItem(CART_STORAGE_KEY, JSON.stringify({ ids, savedAt }));

describe("carrito en sessionStorage", () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    setActivePinia(createPinia());
  });

  it("guarda ids con fecha en sessionStorage y no en localStorage", () => {
    const cart = useCartStore();
    cart.add(5);
    const saved = JSON.parse(sessionStorage.getItem(CART_STORAGE_KEY) ?? "{}");
    expect(saved.ids).toEqual([5]);
    expect(typeof saved.savedAt).toBe("number");
    expect(localStorage.getItem(CART_STORAGE_KEY)).toBeNull();
  });

  it("recupera el carrito de la pestaña", () => {
    seed([1, 2]);
    expect(useCartStore().offerIds).toEqual([1, 2]);
  });

  it("descarta un carrito vencido", () => {
    seed([1, 2], Date.now() - CART_TTL_MS - 1000);
    expect(useCartStore().isEmpty).toBe(true);
  });

  it("borra el carrito heredado de localStorage y no lo usa", () => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify([1, 2, 7, 3]));
    expect(useCartStore().isEmpty).toBe(true);
    expect(localStorage.getItem(CART_STORAGE_KEY)).toBeNull();
  });

  it("ignora datos corruptos", () => {
    sessionStorage.setItem(CART_STORAGE_KEY, "{no es json");
    expect(useCartStore().isEmpty).toBe(true);
  });

  it("replace deja solo el programa indicado", () => {
    const cart = useCartStore();
    cart.add(1);
    cart.add(2);
    cart.replace(9);
    expect(cart.offerIds).toEqual([9]);
  });

  it("al terminar la sesión se vacía el storage y la memoria", () => {
    const cart = useCartStore();
    cart.add(1);
    wipeCartStorage();
    expect(cart.isEmpty).toBe(true);
    expect(sessionStorage.getItem(CART_STORAGE_KEY)).toBeNull();
  });
});
