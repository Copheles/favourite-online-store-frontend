import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  buildProductMovementListParams,
  readShowSalesFromUrl,
  writeShowSalesToUrl,
} from "@/lib/productMovementHistory";
import { readUrlBoolean, writeUrlBoolean } from "@/lib/urlQuery";

type TypeFilter = "IN" | "OUT" | "OUT_RETURN" | "ALL";

describe("buildProductMovementListParams filter matrix", () => {
  const productId = "p1";
  const page = 2;
  const limit = 20;

  for (const typeFilter of ["ALL", "IN", "OUT", "OUT_RETURN"] as const) {
    it(`showSales off with type ${typeFilter} hides sale OUT via includeSaleOut false`, () => {
      const params = buildProductMovementListParams({
        productId,
        showSales: false,
        typeFilter,
        missingPriceActive: false,
        page,
        limit,
      });
      assert.equal(params.includeSaleOut, false);
      assert.equal(params.type, typeFilter);
      assert.equal(params.missingBuyPriceOnly, false);
      assert.equal(params.page, page);
    });

    it(`showSales on with type ${typeFilter} includes sale OUT via includeSaleOut true`, () => {
      const params = buildProductMovementListParams({
        productId,
        showSales: true,
        typeFilter,
        missingPriceActive: false,
        page: 1,
        limit,
      });
      assert.equal(params.includeSaleOut, true);
      assert.equal(params.type, typeFilter);
      assert.equal(params.missingBuyPriceOnly, false);
    });
  }

  it("missing buy price mode omits show sales params", () => {
    const params = buildProductMovementListParams({
      productId,
      showSales: true,
      typeFilter: "OUT" as TypeFilter,
      missingPriceActive: true,
      page: 1,
      limit,
    });
    assert.equal(params.missingBuyPriceOnly, true);
    assert.equal(params.type, "IN");
    assert.equal(params.includeSaleOut, undefined);
  });
});

describe("product movement history URL helpers", () => {
  it("showSales URL defaults to false and toggling resets page param", () => {
    assert.equal(readShowSalesFromUrl(""), false);
    assert.equal(readShowSalesFromUrl("true"), true);
    assert.equal(writeShowSalesToUrl(false), "");

    const params = new URLSearchParams("page=3");
    writeUrlBoolean(params, "showSales", true, false);
    assert.equal(params.get("showSales"), "true");
    params.delete("page");
    writeUrlBoolean(params, "showSales", false, false);
    assert.equal(params.has("showSales"), false);
    assert.equal(readUrlBoolean(new URLSearchParams(), "showSales", false), false);
  });
});