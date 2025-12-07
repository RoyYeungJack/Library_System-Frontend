<script setup>
import { ref, onMounted, watch, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()

const categories = ref([])
const locations = ref([])
const loading = ref(false)
const books = ref([])
const pagination = ref({
  currentPage: 1,
  totalPages: 0,
  totalBooks: 0,
  limit: 12,
  hasNextPage: false,
  hasPrevPage: false
})

// Search filters (initialized from query params)
const searchFilters = ref({
  keyword: route.query.keyword || '',
  category: route.query.category || '',
  location: route.query.location || '',
  sortBy: route.query.sortBy || 'createdAt',
  sortOrder: route.query.sortOrder || 'desc',
  page: parseInt(route.query.page) || 1
})

// Computed property to check if any filters are active
const hasActiveFilters = computed(() => {
  return searchFilters.value.keyword || 
         searchFilters.value.category || 
         searchFilters.value.location
})

// Fetch categories
const fetchCategories = async () => {
  try {
    const response = await fetch('/api/categories')
    const data = await response.json()
    
    if (data.success) {
      categories.value = data.data
    }
  } catch (err) {
    console.error('Failed to fetch categories:', err)
  }
}

// Fetch locations
const fetchLocations = async () => {
  try {
    const response = await fetch('/api/locations')
    const data = await response.json()
    
    if (data.success) {
      locations.value = data.data
    }
  } catch (err) {
    console.error('Failed to fetch locations:', err)
  }
}

// Search books
const searchBooks = async () => {
  try {
    loading.value = true
    
    // Build query string
    const params = new URLSearchParams()
    if (searchFilters.value.keyword) params.append('keyword', searchFilters.value.keyword)
    if (searchFilters.value.category) params.append('category', searchFilters.value.category)
    if (searchFilters.value.location) params.append('location', searchFilters.value.location)
    params.append('sortBy', searchFilters.value.sortBy)
    params.append('sortOrder', searchFilters.value.sortOrder)
    params.append('page', searchFilters.value.page)
    params.append('limit', pagination.value.limit)
    
    const response = await fetch(`/api/books?${params.toString()}`)
    const data = await response.json()
    
    if (data.success) {
      books.value = data.data
      pagination.value = data.pagination
      
      // Update URL with current search state
      updateURL()
    }
  } catch (err) {
    console.error('Search failed:', err)
  } finally {
    loading.value = false
  }
}

// Update URL with current search parameters
const updateURL = () => {
  const query = {}
  
  if (searchFilters.value.keyword) query.keyword = searchFilters.value.keyword
  if (searchFilters.value.category) query.category = searchFilters.value.category
  if (searchFilters.value.location) query.location = searchFilters.value.location
  if (searchFilters.value.sortBy !== 'createdAt') query.sortBy = searchFilters.value.sortBy
  if (searchFilters.value.sortOrder !== 'desc') query.sortOrder = searchFilters.value.sortOrder
  if (searchFilters.value.page > 1) query.page = searchFilters.value.page
  
  router.replace({ query })
}

// Handle search form submission
const handleSearch = () => {
  searchFilters.value.page = 1 // Reset to first page on new search
  searchBooks()
}

// Clear all filters
const clearFilters = () => {
  searchFilters.value = {
    keyword: '',
    category: '',
    location: '',
    sortBy: 'createdAt',
    sortOrder: 'desc',
    page: 1
  }
  searchBooks()
}

// Change page
const changePage = (newPage) => {
  if (newPage < 1 || newPage > pagination.value.totalPages) return
  searchFilters.value.page = newPage
  searchBooks()
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

// Generate page numbers for pagination
const pageNumbers = computed(() => {
  const current = pagination.value.currentPage
  const total = pagination.value.totalPages
  const delta = 2 // Number of pages to show on each side of current page
  const pages = []
  
  for (let i = 1; i <= total; i++) {
    if (
      i === 1 || // First page
      i === total || // Last page
      (i >= current - delta && i <= current + delta) // Pages around current
    ) {
      pages.push(i)
    } else if (pages[pages.length - 1] !== '...') {
      pages.push('...')
    }
  }
  
  return pages
})

// Watch for route changes (browser back/forward)
watch(() => route.query, (newQuery) => {
  searchFilters.value = {
    keyword: newQuery.keyword || '',
    category: newQuery.category || '',
    location: newQuery.location || '',
    sortBy: newQuery.sortBy || 'createdAt',
    sortOrder: newQuery.sortOrder || 'desc',
    page: parseInt(newQuery.page) || 1
  }
  searchBooks()
}, { deep: true })

onMounted(async () => {
  await Promise.all([
    fetchCategories(),
    fetchLocations()
  ])
  await searchBooks()
})
</script>

<template>
  <div class="search-page">
    <div class="mb-4">
      <h1>Search Books</h1>
      <p class="text-muted">Find books using advanced search criteria</p>
    </div>

    <!-- Search Form -->
    <div class="card mb-4">
      <div class="card-body">
        <form @submit.prevent="handleSearch">
          <div class="row g-3">
            <!-- Keyword Search -->
            <div class="col-12">
              <label for="keyword" class="form-label">Keyword Search</label>
              <input
                id="keyword"
                v-model="searchFilters.keyword"
                type="text"
                class="form-control"
                placeholder="Search by title, author, ISBN, or description..."
              />
              <small class="text-muted">Search across title, author, ISBN, and description</small>
            </div>

            <!-- Category Filter -->
            <div class="col-md-4">
              <label for="category" class="form-label">Category</label>
              <select
                id="category"
                v-model="searchFilters.category"
                class="form-select"
              >
                <option value="">All Categories</option>
                <option v-for="category in categories" :key="category" :value="category">
                  {{ category }}
                </option>
              </select>
            </div>

            <!-- Location Filter -->
            <div class="col-md-4">
              <label for="location" class="form-label">Location / Shelf</label>
              <select
                id="location"
                v-model="searchFilters.location"
                class="form-select"
              >
                <option value="">All Locations</option>
                <option v-for="location in locations" :key="location" :value="location">
                  {{ location }}
                </option>
              </select>
            </div>

            <!-- Sort By -->
            <div class="col-md-2">
              <label for="sortBy" class="form-label">Sort By</label>
              <select
                id="sortBy"
                v-model="searchFilters.sortBy"
                class="form-select"
              >
                <option value="title">Title</option>
                <option value="author">Author</option>
                <option value="year">Year</option>
                <option value="createdAt">Date Added</option>
                <option value="viewCount">Popularity</option>
              </select>
            </div>

            <!-- Sort Order -->
            <div class="col-md-2">
              <label for="sortOrder" class="form-label">Order</label>
              <select
                id="sortOrder"
                v-model="searchFilters.sortOrder"
                class="form-select"
              >
                <option value="asc">Ascending</option>
                <option value="desc">Descending</option>
              </select>
            </div>

            <!-- Action Buttons -->
            <div class="col-12">
              <div class="d-flex gap-2">
                <button type="submit" class="btn btn-primary" :disabled="loading">
                  <i class="bi bi-search me-2"></i>Search
                </button>
                <button 
                  type="button" 
                  class="btn btn-outline-secondary" 
                  @click="clearFilters"
                  :disabled="loading || !hasActiveFilters"
                >
                  <i class="bi bi-x-circle me-2"></i>Clear Filters
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>

    <!-- Active Filters Display -->
    <div v-if="hasActiveFilters" class="mb-3">
      <div class="d-flex flex-wrap gap-2 align-items-center">
        <span class="text-muted">Active Filters:</span>
        
        <span v-if="searchFilters.keyword" class="badge bg-primary">
          Keyword: {{ searchFilters.keyword }}
          <button 
            type="button" 
            class="btn-close btn-close-white ms-2" 
            style="font-size: 0.7em;"
            @click="searchFilters.keyword = ''; handleSearch()"
          ></button>
        </span>
        
        <span v-if="searchFilters.category" class="badge bg-info">
          Category: {{ searchFilters.category }}
          <button 
            type="button" 
            class="btn-close btn-close-white ms-2" 
            style="font-size: 0.7em;"
            @click="searchFilters.category = ''; handleSearch()"
          ></button>
        </span>
        
        <span v-if="searchFilters.location" class="badge bg-success">
          Location: {{ searchFilters.location }}
          <button 
            type="button" 
            class="btn-close btn-close-white ms-2" 
            style="font-size: 0.7em;"
            @click="searchFilters.location = ''; handleSearch()"
          ></button>
        </span>
      </div>
    </div>

    <!-- Results Summary -->
    <div class="mb-3">
      <p class="text-muted mb-0">
        <span v-if="!loading">
          Found <strong>{{ pagination.totalBooks }}</strong> 
          {{ pagination.totalBooks === 1 ? 'book' : 'books' }}
          <span v-if="hasActiveFilters">matching your search criteria</span>
        </span>
        <span v-else>Searching...</span>
      </p>
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="text-center py-5">
      <div class="spinner-border text-primary" role="status">
        <span class="visually-hidden">Loading...</span>
      </div>
      <p class="mt-3 text-muted">Searching books...</p>
    </div>

    <!-- No Results -->
    <div v-else-if="books.length === 0" class="text-center py-5">
      <i class="bi bi-search" style="font-size: 4rem; color: #ccc;"></i>
      <h3 class="mt-3">No Books Found</h3>
      <p class="text-muted">
        <span v-if="hasActiveFilters">
          No books match your search criteria. Try adjusting your filters.
        </span>
        <span v-else>
          The library is empty. Add some books to get started.
        </span>
      </p>
      <button 
        v-if="hasActiveFilters" 
        class="btn btn-primary mt-3" 
        @click="clearFilters"
      >
        Clear All Filters
      </button>
    </div>

    <!-- Search Results -->
    <div v-else>
      <div class="row g-4 mb-4">
        <div 
          v-for="book in books" 
          :key="book._id" 
          class="col-lg-3 col-md-4 col-sm-6"
        >
          <div class="card h-100 book-card">
            <RouterLink :to="`/book/detail/${book._id}`" class="text-decoration-none">
              <img 
                :src="book.coverImage" 
                :alt="book.title"
                class="card-img-top"
                style="height: 250px; object-fit: cover;"
              />
              <div class="card-body">
                <h5 class="card-title text-dark text-truncate" :title="book.title">
                  {{ book.title }}
                </h5>
                <p class="card-text text-muted mb-2">
                  <small>by {{ book.author }}</small>
                </p>
                <div class="d-flex justify-content-between align-items-center mb-2">
                  <span class="badge bg-primary">{{ book.category }}</span>
                  <span class="badge bg-secondary">{{ book.location }}</span>
                </div>
                <p class="card-text text-muted small mb-2">
                  <i class="bi bi-calendar me-1"></i>{{ book.year }}
                </p>
                <p class="card-text small text-truncate-2" style="height: 2.5em; overflow: hidden;">
                  {{ book.description }}
                </p>
                <div class="d-flex justify-content-between align-items-center mt-2">
                  <small class="text-muted">
                    <i class="bi bi-eye me-1"></i>{{ book.viewCount || 0 }} views
                  </small>
                  <span v-if="book.isHighlighted" class="badge bg-warning text-dark">
                    <i class="bi bi-star-fill"></i> Featured
                  </span>
                </div>
              </div>
            </RouterLink>
          </div>
        </div>
      </div>

      <!-- Pagination -->
      <nav v-if="pagination.totalPages > 1" aria-label="Search results pagination">
        <ul class="pagination justify-content-center">
          <!-- Previous Button -->
          <li class="page-item" :class="{ disabled: !pagination.hasPrevPage }">
            <a 
              class="page-link" 
              href="#" 
              @click.prevent="changePage(searchFilters.page - 1)"
              :aria-disabled="!pagination.hasPrevPage"
            >
              <i class="bi bi-chevron-left"></i>
            </a>
          </li>

          <!-- Page Numbers -->
          <li 
            v-for="(page, index) in pageNumbers" 
            :key="index"
            class="page-item"
            :class="{ 
              active: page === pagination.currentPage,
              disabled: page === '...'
            }"
          >
            <a 
              v-if="page !== '...'"
              class="page-link" 
              href="#" 
              @click.prevent="changePage(page)"
            >
              {{ page }}
            </a>
            <span v-else class="page-link">...</span>
          </li>

          <!-- Next Button -->
          <li class="page-item" :class="{ disabled: !pagination.hasNextPage }">
            <a 
              class="page-link" 
              href="#" 
              @click.prevent="changePage(searchFilters.page + 1)"
              :aria-disabled="!pagination.hasNextPage"
            >
              <i class="bi bi-chevron-right"></i>
            </a>
          </li>
        </ul>

        <!-- Page Info -->
        <p class="text-center text-muted">
          Page {{ pagination.currentPage }} of {{ pagination.totalPages }}
          ({{ books.length }} books on this page)
        </p>
      </nav>
    </div>
  </div>
</template>

<style scoped>
.book-card {
  transition: transform 0.2s, box-shadow 0.2s;
}

.book-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.text-truncate-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.pagination .page-link {
  color: #0d6efd;
}

.pagination .page-item.active .page-link {
  background-color: #0d6efd;
  border-color: #0d6efd;
}

.pagination .page-item.disabled .page-link {
  cursor: not-allowed;
}

.badge {
  font-size: 0.75rem;
}

.btn-close-white {
  opacity: 0.8;
}

.btn-close-white:hover {
  opacity: 1;
}
</style>