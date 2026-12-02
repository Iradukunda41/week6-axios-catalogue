# Product Catalogue (Axios)

Vite + Tailwind + Axios, using the DummyJSON API.

## Reflection

Three things that were shorter with Axios than with fetch:
1. No `.json()` step. The parsed body is already in `response.data`.
2. `params: { limit, skip }` builds the query string for me.
3. `axios.create({ baseURL, timeout })` means no repeated URLs, and HTTP errors
   (404, 500) go straight to `catch` without checking `res.ok`.

One thing I still had to handle myself:
- Cancelling old requests with `AbortController` and ignoring the cancel error
  with `axios.isCancel`, plus showing loading and error states in the UI.