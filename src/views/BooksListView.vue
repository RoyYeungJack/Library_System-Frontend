<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useAuth } from '@/composables/useAuth'

const router = useRouter()
const { getAuthHeaders, user, isAuthenticated } = useAuth()

const books = ref([])
const categories = ref([])
const loading = ref(false)
const error = ref(null)

// Pagination and filters
const currentPage = ref(1)
const totalPages = ref(1)
const totalBooks = ref(0)
const limit = ref(12)

const selectedCategory = ref('')
const searchQuery = ref('')

// Hardcoded categories (matching backend)
const ALLOWED_CATEGORIES = [
  'Science',
  'Technology',
  'Engineering',
  'Mathematics',
  'Arts',
  'Literature',
  'History',
  'Geography',
  'Philosophy',
  'Psychology',
  'Sociology',
  'Economics',
  'Business',
  'Law',
  'Medicine',
  'Health',
  'Education',
  'Politics',
  'Religion',
  'Environment'
]

// Check if user is admin
const isAdmin = computed(() => {
  return user.value?.role === 'admin'
})

// Fetch books with filters
const fetchBooks = async () => {
  try {
    loading.value = true
    error.value = null
    
    const params = new URLSearchParams({
      page: currentPage.value,
      limit: limit.value
    })
    
    if (selectedCategory.value) {
      params.append('category', selectedCategory.value)
    }
    
    if (searchQuery.value) {
      params.append('keyword', searchQuery.value)
    }
    
    const response = await fetch(`/api/books?${params}`, {
      headers: getAuthHeaders()
    })
    const data = await response.json()
    
    if (data.success) {
      books.value = data.data
      totalPages.value = data.pagination.totalPages
      totalBooks.value = data.pagination.totalBooks
      currentPage.value = data.pagination.currentPage
    } else {
      error.value = data.message || 'Failed to fetch books'
    }
  } catch (err) {
    error.value = 'Failed to load books'
    console.error('Error fetching books:', err)
  } finally {
    loading.value = false
  }
}

// Handle filter change
const handleFilterChange = () => {
  currentPage.value = 1
  fetchBooks()
}

// Handle search
const handleSearch = () => {
  currentPage.value = 1
  fetchBooks()
}

// Clear all filters
const clearFilters = () => {
  selectedCategory.value = ''
  searchQuery.value = ''
  handleFilterChange()
}

// Handle pagination
const goToPage = (page) => {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page
    window.scrollTo(0, 0)
  }
}

// Delete book (admin only)
const deleteBook = async (bookId) => {
  if (!confirm('Are you sure you want to delete this book?')) {
    return
  }
  
  try {
    const response = await fetch(`/api/books/${bookId}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    })
    
    const data = await response.json()
    
    if (data.success) {
      alert('Book deleted successfully')
      fetchBooks()
    } else {
      alert(data.message || 'Failed to delete book')
    }
  } catch (err) {
    console.error('Error deleting book:', err)
    alert('Failed to delete book')
  }
}

// Borrow book
const borrowBook = async (bookId) => {
  if (!isAuthenticated.value) {
    alert('Please log in to borrow books')
    router.push('/login')
    return
  }

  try {
    const response = await fetch(`/api/books/${bookId}/borrow`, {
      method: 'POST',
      headers: {
        ...getAuthHeaders(),
        'Content-Type': 'application/json'
      }
    })
    
    const data = await response.json()
    
    if (data.success) {
      alert('Book borrowed successfully!')
      fetchBooks() // Refresh the list to update availability
    } else {
      alert(data.message || 'Failed to borrow book')
    }
  } catch (err) {
    console.error('Error borrowing book:', err)
    alert('Failed to borrow book')
  }
}

// Check if book is available (not currently borrowed)
const isBookAvailable = async (bookId) => {
  try {
    const response = await fetch(`/api/books/${bookId}/borrow-status`, {
      headers: getAuthHeaders()
    })
    
    if (response.ok) {
      const data = await response.json()
      return data.available
    }
    
    // If endpoint doesn't exist, we'll check in real-time when borrowing
    return true
  } catch (err) {
    console.error('Error checking book availability:', err)
    return true
  }
}

// Computed pagination range
const paginationRange = computed(() => {
  const range = []
  const maxPages = 5
  let start = Math.max(1, currentPage.value - Math.floor(maxPages / 2))
  let end = Math.min(totalPages.value, start + maxPages - 1)
  
  if (end - start < maxPages - 1) {
    start = Math.max(1, end - maxPages + 1)
  }
  
  for (let i = start; i <= end; i++) {
    range.push(i)
  }
  
  return range
})

// Watch for page changes
watch(currentPage, () => {
  fetchBooks()
})

onMounted(() => {
  categories.value = ALLOWED_CATEGORIES
  fetchBooks()
})
</script>

<template>
  <div class="books-view">
    <div class="d-flex justify-content-between align-items-center mb-4">
      <h1>All Books</h1>
      <RouterLink 
        v-if="isAdmin" 
        to="/book/add" 
        class="btn btn-primary"
      >
        <i class="bi bi-plus-circle"></i> Add Book
      </RouterLink>
    </div>
    
    <!-- Filters -->
    <div class="card mb-4">
      <div class="card-body">
        <div class="row g-3">
          <!-- Search Bar -->
          <div class="col-md-6">
            <label for="searchQuery" class="form-label">Search Books</label>
            <div class="input-group">
              <input 
                id="searchQuery"
                v-model="searchQuery"
                type="text"
                class="form-control"
                placeholder="Search by title, author, ISBN, or description..."
                @keyup.enter="handleSearch"
              />
              <button 
                class="btn btn-outline-secondary" 
                type="button"
                @click="handleSearch"
              >
                <i class="bi bi-search"></i> Search
              </button>
            </div>
          </div>
          
          <!-- Category Filter -->
          <div class="col-md-4">
            <label for="categoryFilter" class="form-label">Filter by Category</label>
            <select 
              id="categoryFilter"
              v-model="selectedCategory" 
              class="form-select"
              @change="handleFilterChange"
            >
              <option value="">All Categories</option>
              <option 
                v-for="category in categories" 
                :key="category" 
                :value="category"
              >
                {{ category }}
              </option>
            </select>
          </div>
          
          <!-- Clear Filters -->
          <div class="col-md-2 d-flex align-items-end">
            <button 
              v-if="selectedCategory || searchQuery"
              class="btn btn-outline-secondary w-100" 
              @click="clearFilters"
            >
              Clear Filters
            </button>
          </div>
        </div>
        
        <!-- Results Info -->
        <div class="mt-3">
          <small class="text-muted">
            Showing {{ totalBooks }} book(s)
            <span v-if="selectedCategory"> in {{ selectedCategory }}</span>
            <span v-if="searchQuery"> matching "{{ searchQuery }}"</span>
          </small>
        </div>
      </div>
    </div>
    
    <!-- Loading State -->
    <div v-if="loading" class="text-center py-5">
      <div class="spinner-border" role="status">
        <span class="visually-hidden">Loading...</span>
      </div>
    </div>
    
    <!-- Error State -->
    <div v-if="error" class="alert alert-danger" role="alert">
      {{ error }}
    </div>
    
    <!-- No Results -->
    <div v-if="!loading && books.length === 0" class="text-center py-5">
      <div class="mb-3">
        <i class="bi bi-book" style="font-size: 4rem; color: #ccc;"></i>
      </div>
      <p class="text-muted mb-3">No books found.</p>
      <RouterLink 
        v-if="isAdmin" 
        to="/book/add" 
        class="btn btn-primary"
      >
        Add Your First Book
      </RouterLink>
      <button 
        v-else-if="selectedCategory || searchQuery"
        class="btn btn-secondary"
        @click="clearFilters"
      >
        Clear Filters
      </button>
    </div>
    
    <!-- Books Grid -->
    <div v-if="!loading && books.length > 0">
      <div class="row row-cols-1 row-cols-md-3 row-cols-lg-4 g-4 mb-4">
        <div v-for="book in books" :key="book._id" class="col">
          <div class="card h-100 shadow-sm">
            <!-- Book Cover -->
            <RouterLink 
              :to="`/book/detail/${book._id}`"
              class="text-decoration-none"
            >
              <div class="position-relative">
                <img 
                  :src="book.coverImage || 'https://via.placeholder.com/300x400?text=No+Image'" 
                  class="card-img-top"
                  :alt="book.title"
                  style="height: 300px; object-fit: cover; cursor: pointer;"
                />
                <!-- Highlighted Badge -->
                <span 
                  v-if="book.isHighlighted"
                  class="position-absolute top-0 end-0 badge bg-warning m-2"
                >
                  <i class="bi bi-star-fill"></i> Featured
                </span>
              </div>
            </RouterLink>
            
            <!-- Book Info -->
            <div class="card-body">
              <h5 class="card-title text-truncate" :title="book.title">{{ book.title }}</h5>
              <p class="card-text text-muted mb-1 text-truncate" :title="book.author">
                <i class="bi bi-person"></i> {{ book.author }}
              </p>
              <p class="card-text mb-2">
                <span class="badge bg-secondary">{{ book.category }}</span>
              </p>
              <p class="card-text small text-muted mb-0">
                <i class="bi bi-geo-alt"></i> {{ book.location }}
              </p>
              <p v-if="book.viewCount > 0" class="card-text small text-muted mb-0">
                <i class="bi bi-eye"></i> {{ book.viewCount }} views
              </p>
            </div>
            
            <!-- Action Buttons -->
            <div class="card-footer bg-transparent border-0 pt-0">
              <!-- Admin Actions -->
              <div v-if="isAdmin" class="d-grid gap-2">
                <RouterLink 
                  :to="`/book/detail/${book._id}`" 
                  class="btn btn-sm btn-outline-primary"
                >
                  View Details
                </RouterLink>
                <div class="btn-group" role="group">
                  <RouterLink 
                    :to="`/book/edit/${book._id}`" 
                    class="btn btn-sm btn-outline-secondary"
                  >
                    <i class="bi bi-pencil"></i> Edit
                  </RouterLink>
                  <button 
                    class="btn btn-sm btn-outline-danger" 
                    @click="deleteBook(book._id)"
                  >
                    <i class="bi bi-trash"></i> Delete
                  </button>
                </div>
              </div>
              
              <!-- User Actions -->
              <div v-else class="d-grid gap-2">
                <RouterLink 
                  :to="`/book/detail/${book._id}`" 
                  class="btn btn-sm btn-outline-primary"
                >
                  View Details
                </RouterLink>
                <button 
                  v-if="isAuthenticated"
                  class="btn btn-sm btn-success" 
                  @click="borrowBook(book._id)"
                >
                  <i class="bi bi-bookmark-plus"></i> Borrow Book
                </button>
                <RouterLink
                  v-else
                  to="/login"
                  class="btn btn-sm btn-primary"
                >
                  <i class="bi bi-box-arrow-in-right"></i> Login to Borrow
                </RouterLink>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <!-- Pagination -->
      <nav v-if="totalPages > 1" aria-label="Books pagination">
        <ul class="pagination justify-content-center">
          <li class="page-item" :class="{ disabled: currentPage === 1 }">
            <button 
              class="page-link" 
              @click="goToPage(currentPage - 1)"
              :disabled="currentPage === 1"
            >
              Previous
            </button>
          </li>
          
          <li 
            v-for="page in paginationRange" 
            :key="page"
            class="page-item"
            :class="{ active: page === currentPage }"
          >
            <button class="page-link" @click="goToPage(page)">
              {{ page }}
            </button>
          </li>
          
          <li class="page-item" :class="{ disabled: currentPage === totalPages }">
            <button 
              class="page-link" 
              @click="goToPage(currentPage + 1)"
              :disabled="currentPage === totalPages"
            >
              Next
            </button>
          </li>
        </ul>
      </nav>
    </div>
  </div>
</template>

<style scoped>
.card {
  transition: transform 0.2s, box-shadow 0.2s;
}

.card:hover {
  transform: translateY(-5px);
  box-shadow: 0 8px 16px rgba(0, 0, 0, 0.1);
}

.card-img-top {
  transition: opacity 0.2s;
}

.card:hover .card-img-top {
  opacity: 0.9;
}

.text-truncate {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.btn-group {
  width: 100%;
}

.btn-group .btn {
  flex: 1;
}
</style>