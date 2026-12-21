import React from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Provider } from './lib/store'
import App from './App'
import 'leaflet/dist/leaflet.css'
import './index.css'
const client = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 15000 } },
})
createRoot(document.getElementById('root')).render(
  <QueryClientProvider client={client}>
    <HashRouter>
      <Provider>
        <App />
      </Provider>
    </HashRouter>
  </QueryClientProvider>,
)
