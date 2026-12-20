import { beforeEach, describe, expect, it, vi } from "vitest";

const post = vi.hoisted(() => vi.fn());

vi.mock("@/shared/helpers/axios/api-fractal", () => ({
  default: { post, get: vi.fn() },
}));

import { checkoutService } from "@/modules/checkout/services/checkout.service";

describe("compra con captcha", () => {
  beforeEach(() => {
    post.mockReset();
    post.mockResolvedValue({
      success: true,
      data: { payment_status: "paid", enrollment_id: 7 },
    });
  });

  it("envía el token y la respuesta del captcha junto con la compra", async () => {
    await checkoutService.purchase([3, 4], 9, {
      captcha_token: "tok",
      captcha_answer: "K7QM4Z",
    });

    expect(post).toHaveBeenCalledTimes(1);
    const [url, body] = post.mock.calls[0];
    expect(url).toBe("checkout/purchase");
    expect(body).toEqual({
      offer_id: [3, 4],
      payment_method_id: 9,
      captcha_token: "tok",
      captcha_answer: "K7QM4Z",
    });
  });
});
