declare namespace ExpectWebdriverIO {
  interface Matchers<R extends void | Promise<void>, T> {
    /**
     * Every card of the product list, read top to bottom through all its screens, against the expected names: as a set,
     * or in this order with `inOrder`. Typed for any object with `productNames()`, that is `productsPage`.
     * Registered at run time by `import '../../matchers/productList';` in the spec: without that import the type check
     * passes and the run fails with `toListProducts is not a function`.
     */
    toListProducts: T extends { productNames(): Promise<string[]> }
      ? (expected: string[], options?: { inOrder?: boolean }) => Promise<R>
      : never;
  }
}
