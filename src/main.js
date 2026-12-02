import "./style.css"
import axios from "axios"
import {
  getProducts,
  searchProducts,
  getProduct,
  getCategories,
  getByCategory,
} from "./api/products.js"

const LIMIT = 12

const grid = document.querySelector("#grid")
const errorBox = document.querySelector("#error")
const categorySelect = document.querySelector("#category")
const searchInput = document.querySelector("#search")
const loadMoreBtn = document.querySelector("#load-more")
const dialog = document.querySelector("#dialog")
const dialogContent = document.querySelector("#dialog-content")

// State: "all" uses pagination; "category" and "search" show their full result
let mode = "all"
let skip = 0
let total = 0
let controller // used to cancel the previous request

/* ---------- UI helpers ---------- */

function showSkeleton() {
  grid.innerHTML = Array.from(
    { length: LIMIT },
    () => `<div class="h-64 animate-pulse rounded-lg bg-gray-200"></div>`
  ).join("")
}

function showError(message) {
  errorBox.textContent = message
  errorBox.classList.remove("hidden")
}

function clearError() {
  errorBox.classList.add("hidden")
}

function card(p) {
  return `
    <article data-id="${p.id}" class="cursor-pointer rounded-lg bg-white p-3 shadow hover:shadow-md">
      <img src="${p.thumbnail}" alt="${p.title}" class="h-40 w-full object-contain" />
      <h2 class="mt-2 font-semibold">${p.title}</h2>
      <p class="text-sm text-gray-600">$${p.price} · ⭐ ${p.rating}</p>
    </article>`
}

function render(products) {
  if (products.length === 0) {
    grid.innerHTML = `<p class="col-span-full text-center text-gray-500">No products found.</p>`
    return
  }
  grid.innerHTML = products.map(card).join("")
}

function updateLoadMore(loadedCount) {
  const show = mode === "all" && loadedCount < total
  loadMoreBtn.classList.toggle("hidden", !show)
}

function startRequest() {
  controller?.abort() // cancel whatever was still running
  controller = new AbortController()
  clearError()
  showSkeleton()
  return controller.signal
}

function handleError(err, message) {
  if (axios.isCancel(err)) return // cancelled on purpose, not an error
  grid.innerHTML = ""
  showError(message)
}

/* ---------- Loading data ---------- */

async function loadFirstPage(signal) {
  mode = "all"
  skip = 0
  const data = await getProducts({ limit: LIMIT, skip, signal })
  total = data.total
  render(data.products)
  updateLoadMore(data.products.length)
}

async function init() {
  const signal = startRequest()
  try {
    // Step 3: load categories and products in parallel
    const [data, categories] = await Promise.all([
      getProducts({ limit: LIMIT, skip: 0, signal }),
      getCategories(),
    ])
    mode = "all"
    skip = 0
    total = data.total
    categorySelect.insertAdjacentHTML(
      "beforeend",
      categories
        .map((slug) => `<option value="${slug}">${slug.replace(/-/g, " ")}</option>`)
        .join("")
    )
    render(data.products)
    updateLoadMore(data.products.length)
  } catch (err) {
    handleError(err, "Could not load products. Please try again.")
  }
}

/* ---------- Step 3: category ---------- */

categorySelect.addEventListener("change", async () => {
  searchInput.value = ""
  const signal = startRequest()
  try {
    if (categorySelect.value === "") {
      await loadFirstPage(signal)
    } else {
      mode = "category"
      const products = await getByCategory(categorySelect.value, signal)
      render(products)
      updateLoadMore(products.length)
    }
  } catch (err) {
    handleError(err, "Could not load this category.")
  }
})

/* ---------- Step 4: search, cancelling the previous request ---------- */

searchInput.addEventListener("input", async () => {
  categorySelect.value = ""
  const signal = startRequest()
  const q = searchInput.value.trim()
  try {
    if (q === "") {
      await loadFirstPage(signal)
    } else {
      mode = "search"
      const products = await searchProducts(q, signal)
      render(products)
      updateLoadMore(products.length)
    }
  } catch (err) {
    handleError(err, "Search failed. Please try again.")
  }
})

/* ---------- Step 5: load more ---------- */

loadMoreBtn.addEventListener("click", async () => {
  loadMoreBtn.disabled = true
  loadMoreBtn.textContent = "Loading..."
  try {
    skip += LIMIT
    const data = await getProducts({ limit: LIMIT, skip })
    grid.insertAdjacentHTML("beforeend", data.products.map(card).join(""))
    updateLoadMore(skip + data.products.length)
  } catch (err) {
    skip -= LIMIT
    showError("Could not load more products.")
  } finally {
    loadMoreBtn.disabled = false
    loadMoreBtn.textContent = "Load more"
  }
})

/* ---------- Step 6: details dialog ---------- */

grid.addEventListener("click", async (e) => {
  const cardEl = e.target.closest("[data-id]")
  if (!cardEl) return
  dialogContent.innerHTML = `<p class="p-6 text-center text-gray-500">Loading...</p>`
  dialog.showModal()
  try {
    const p = await getProduct(cardEl.dataset.id)
    dialogContent.innerHTML = `
      <img src="${p.thumbnail}" alt="${p.title}" class="mx-auto h-48 object-contain" />
      <h2 class="mt-2 text-xl font-bold">${p.title}</h2>
      <p class="text-sm text-gray-500">${p.brand ?? "No brand"} · ${p.category}</p>
      <p class="mt-2">${p.description}</p>
      <p class="mt-2 font-semibold">$${p.price} · ⭐ ${p.rating} · Stock: ${p.stock}</p>
      <button id="close-dialog" class="mt-4 rounded bg-gray-800 px-4 py-2 text-white">Close</button>`
    document.querySelector("#close-dialog").addEventListener("click", () => dialog.close())
  } catch (err) {
    dialogContent.innerHTML = `
      <p class="text-red-700">Could not load product details.</p>
      <button id="close-dialog" class="mt-4 rounded bg-gray-800 px-4 py-2 text-white">Close</button>`
    document.querySelector("#close-dialog").addEventListener("click", () => dialog.close())
  }
})

// Clicking the dark backdrop closes the dialog (optional nicety)
dialog.addEventListener("click", (e) => {
  if (e.target === dialog) dialog.close()
})

init()