import { dummy } from "./client.js"

export async function getProducts({ limit = 12, skip = 0, signal } = {}) {
  const { data } = await dummy.get("/products", { params: { limit, skip }, signal })
  return data // { products, total, skip, limit }
}

export async function searchProducts(q, signal) {
  const { data } = await dummy.get("/products/search", { params: { q }, signal })
  return data.products
}

export async function getProduct(id) {
  const { data } = await dummy.get(`/products/${id}`)
  return data
}

export async function getCategories() {
  const { data } = await dummy.get("/products/category-list")
  return data
}

export async function getByCategory(slug, signal) {
  const { data } = await dummy.get(`/products/category/${slug}`, { signal })
  return data.products
}