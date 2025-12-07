<script setup>
import { ref, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import { useAuth } from '@/composables/useAuth'

const { getAuthHeaders, isAuthenticated } = useAuth()

const highlightedBooks = ref([])
const latestBooks = ref([])
const trendingBooks = ref([])
const hotBooks = ref([])
const loading = ref(true)
const error = ref(null)

// Fetch highlighted books for carousel
const fetchHighlightedBooks = async () => {
  try {
    // Build URL with auth headers only if authenticated
    const headers = isAuthenticated.value ? {
      ...getAuthHeaders()
    } : {}
    
    const response = await fetch('/api/books?isHighlighted=true&limit=10', {
      headers
    })
    const data = await response.json()
    
    if (data.success) {
      highlightedBooks.value = data.data
    }
  } catch (err) {
    console.error('Failed to fetch highlighted books:', err)
  }
}

// Fetch latest 6 books (sorted by createdAt)
const fetchLatestBooks = async () => {
  try {
    const headers = isAuthenticated.value ? {
      ...getAuthHeaders()
    } : {}
    
    const response = await fetch('/api/books?sortBy=createdAt&sortOrder=desc&limit=6', {
      headers
    })
    const data = await response.json()
    
    if (data.success) {
      latestBooks.value = data.data
    }
  } catch (err) {
    console.error('Failed to fetch latest books:', err)
  }
}

// Fetch trending books (recently borrowed - sorted by updatedAt)
const fetchTrendingBooks = async () => {
  try {
    const headers = isAuthenticated.value ? {
      ...getAuthHeaders()
    } : {}
    
    const response = await fetch('/api/books?sortBy=updatedAt&sortOrder=desc&limit=6', {
      headers
    })
    const data = await response.json()
    
    if (data.success) {
      trendingBooks.value = data.data
    }
  } catch (err) {
    console.error('Failed to fetch trending books:', err)
  }
}

// Fetch hot books (most viewed)
const fetchHotBooks = async () => {
  try {
    const headers = isAuthenticated.value ? {
      ...getAuthHeaders()
    } : {}
    
    const response = await fetch('/api/books?sortBy=viewCount&sortOrder=desc&limit=6', {
      headers
    })
    const data = await response.json()
    
    if (data.success) {
      hotBooks.value = data.data
    }
  } catch (err) {
    console.error('Failed to fetch hot books:', err)
  }
}

onMounted(async () => {
  try {
    loading.value = true
    await Promise.all([
      fetchHighlightedBooks(),
      fetchLatestBooks(),
      fetchTrendingBooks(),
      fetchHotBooks()
    ])
  } catch (err) {
    error.value = 'Failed to load books'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="home">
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

    <!-- Not Authenticated Message -->
    <div v-if="!loading && !isAuthenticated" class="alert alert-info mb-4">
      <h5>👋 Welcome to Online Library!</h5>
      <p class="mb-2">Please <RouterLink to="/login" class="alert-link">sign in</RouterLink> to browse books and borrow them.</p>
    </div>

    <!-- Highlighted Books Carousel -->
    <div v-if="!loading && highlightedBooks.length > 0" class="mb-5">
      <h2 class="mb-4">📌 Featured Books</h2>
      
      <div id="carouselHighlighted" class="carousel slide" data-bs-ride="carousel">
        <div class="carousel-indicators">
          <button 
            v-for="(book, index) in highlightedBooks" 
            :key="book._id"
            type="button" 
            data-bs-target="#carouselHighlighted" 
            :data-bs-slide-to="index"
            :class="{ active: index === 0 }"
            :aria-current="index === 0"
            :aria-label="`Slide ${index + 1}`"
          ></button>
        </div>
        
        <div class="carousel-inner">
          <div 
            v-for="(book, index) in highlightedBooks" 
            :key="book._id"
            class="carousel-item"
            :class="{ active: index === 0 }"
          >
            <div class="carousel-content p-4">
              <div class="row align-items-center">
                <div class="col-md-4">
                  <img 
                    :src="book.coverImage || 'https://via.placeholder.com/400x600?text=No+Image'" 
                    :alt="book.title"
                    class="img-fluid rounded"
                  />
                </div>
                <div class="col-md-8">
                  <h3>{{ book.title }}</h3>
                  <p class="text-muted">by {{ book.author }}</p>
                  <p class="mb-2">
                    <span class="badge bg-secondary me-2">{{ book.category }}</span>
                    <span class="badge bg-info">{{ book.location }}</span>
                  </p>
                  <p>{{ book.description || 'No description available.' }}</p>
                  <RouterLink 
                    v-if="isAuthenticated"
                    :to="`/book/detail/${book._id}`" 
                    class="btn btn-primary"
                  >
                    View Details
                  </RouterLink>
                  <RouterLink 
                    v-else
                    to="/login" 
                    class="btn btn-outline-primary"
                  >
                    Sign in to View
                  </RouterLink>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <button 
          class="carousel-control-prev" 
          type="button" 
          data-bs-target="#carouselHighlighted" 
          data-bs-slide="prev"
        >
          <span class="carousel-control-prev-icon" aria-hidden="true"></span>
          <span class="visually-hidden">Previous</span>
        </button>
        <button 
          class="carousel-control-next" 
          type="button" 
          data-bs-target="#carouselHighlighted" 
          data-bs-slide="next"
        >
          <span class="carousel-control-next-icon" aria-hidden="true"></span>
          <span class="visually-hidden">Next</span>
        </button>
      </div>
    </div>

    <!-- No Highlighted Books Message -->
    <div v-if="!loading && isAuthenticated && highlightedBooks.length === 0" class="alert alert-info mb-5">
      No highlighted books available. Add some books and mark them as highlighted!
    </div>

    <!-- Latest Books Section -->
    <div v-if="!loading && latestBooks.length > 0" class="mb-5">
      <div class="d-flex justify-content-between align-items-center mb-4">
        <h2>🆕 Latest Additions</h2>
        <RouterLink v-if="isAuthenticated" to="/books" class="btn btn-outline-primary">View All Books</RouterLink>
      </div>
      
      <div class="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-4">
        <div v-for="book in latestBooks" :key="book._id" class="col">
          <div class="card h-100 shadow-sm">
            <RouterLink 
              v-if="isAuthenticated"
              :to="`/book/detail/${book._id}`"
              class="text-decoration-none"
            >
              <img 
                :src="book.coverImage || 'https://via.placeholder.com/300x400?text=No+Image'" 
                class="card-img-top"
                :alt="book.title"
                style="height: 300px; object-fit: cover; cursor: pointer;"
              />
            </RouterLink>
            <img 
              v-else
              :src="book.coverImage || 'https://via.placeholder.com/300x400?text=No+Image'" 
              class="card-img-top"
              :alt="book.title"
              style="height: 300px; object-fit: cover;"
            />
            <div class="card-body">
              <h5 class="card-title">{{ book.title }}</h5>
              <p class="card-text text-muted">{{ book.author }}</p>
              <p class="card-text small">
                {{ book.description ? book.description.substring(0, 100) + '...' : 'No description available.' }}
              </p>
            </div>
            <div class="card-footer bg-transparent">
              <RouterLink 
                v-if="isAuthenticated"
                :to="`/book/detail/${book._id}`" 
                class="btn btn-sm btn-outline-primary w-100"
              >
                View Details
              </RouterLink>
              <RouterLink 
                v-else
                to="/login" 
                class="btn btn-sm btn-outline-secondary w-100"
              >
                Sign in to View
              </RouterLink>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Trending Books Section -->
    <div v-if="!loading && trendingBooks.length > 0" class="mb-5">
      <div class="d-flex justify-content-between align-items-center mb-4">
        <h2>📈 Trending Books</h2>
      </div>
      
      <div class="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-4">
        <div v-for="book in trendingBooks" :key="book._id" class="col">
          <div class="card h-100 shadow-sm border-warning">
            <RouterLink 
              v-if="isAuthenticated"
              :to="`/book/detail/${book._id}`"
              class="text-decoration-none"
            >
              <img 
                :src="book.coverImage || 'https://via.placeholder.com/300x400?text=No+Image'" 
                class="card-img-top"
                :alt="book.title"
                style="height: 300px; object-fit: cover; cursor: pointer;"
              />
            </RouterLink>
            <img 
              v-else
              :src="book.coverImage || 'https://via.placeholder.com/300x400?text=No+Image'" 
              class="card-img-top"
              :alt="book.title"
              style="height: 300px; object-fit: cover;"
            />
            <div class="card-body">
              <h5 class="card-title">{{ book.title }}</h5>
              <p class="card-text text-muted">{{ book.author }}</p>
              <p class="card-text small">
                {{ book.description ? book.description.substring(0, 100) + '...' : 'No description available.' }}
              </p>
            </div>
            <div class="card-footer bg-transparent">
              <RouterLink 
                v-if="isAuthenticated"
                :to="`/book/detail/${book._id}`" 
                class="btn btn-sm btn-outline-warning w-100"
              >
                View Details
              </RouterLink>
              <RouterLink 
                v-else
                to="/login" 
                class="btn btn-sm btn-outline-secondary w-100"
              >
                Sign in to View
              </RouterLink>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Hot Books Section -->
    <div v-if="!loading && hotBooks.length > 0" class="mb-5">
      <div class="d-flex justify-content-between align-items-center mb-4">
        <h2>🔥 Hot Books</h2>
      </div>
      
      <div class="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-4">
        <div v-for="book in hotBooks" :key="book._id" class="col">
          <div class="card h-100 shadow-sm border-danger">
            <div class="position-relative">
              <RouterLink 
                v-if="isAuthenticated"
                :to="`/book/detail/${book._id}`"
                class="text-decoration-none"
              >
                <img 
                  :src="book.coverImage || 'https://via.placeholder.com/300x400?text=No+Image'" 
                  class="card-img-top"
                  :alt="book.title"
                  style="height: 300px; object-fit: cover; cursor: pointer;"
                />
              </RouterLink>
              <img 
                v-else
                :src="book.coverImage || 'https://via.placeholder.com/300x400?text=No+Image'" 
                class="card-img-top"
                :alt="book.title"
                style="height: 300px; object-fit: cover;"
              />
              <span class="position-absolute top-0 end-0 badge bg-danger m-2">
                👁️ {{ book.viewCount || 0 }} views
              </span>
            </div>
            <div class="card-body">
              <h5 class="card-title">{{ book.title }}</h5>
              <p class="card-text text-muted">{{ book.author }}</p>
              <p class="card-text small">
                {{ book.description ? book.description.substring(0, 100) + '...' : 'No description available.' }}
              </p>
            </div>
            <div class="card-footer bg-transparent">
              <RouterLink 
                v-if="isAuthenticated"
                :to="`/book/detail/${book._id}`" 
                class="btn btn-sm btn-outline-danger w-100"
              >
                View Details
              </RouterLink>
              <RouterLink 
                v-else
                to="/login" 
                class="btn btn-sm btn-outline-secondary w-100"
              >
                Sign in to View
              </RouterLink>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.carousel {
  background-color: #f8f9fa;
  border-radius: 8px;
}

.carousel-content {
  min-height: 400px;
}

.carousel-control-prev-icon,
.carousel-control-next-icon {
  background-color: rgba(0, 0, 0, 0.5);
  border-radius: 50%;
  padding: 20px;
}

.card {
  transition: transform 0.2s, box-shadow 0.2s;
}

.card:hover {
  transform: translateY(-5px);
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
}

.border-warning {
  border-left: 4px solid #ffc107 !important;
}

.border-danger {
  border-left: 4px solid #dc3545 !important;
}

@media (max-width: 768px) {
  .carousel-content .row {
    flex-direction: column-reverse;
  }
  
  .carousel-content {
    min-height: 500px;
  }
}
</style>