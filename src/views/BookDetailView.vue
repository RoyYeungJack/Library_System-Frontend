<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuth } from '@/composables/useAuth'

const route = useRoute()
const router = useRouter()
const { user, isAdmin, getAuthHeaders } = useAuth()

const book = ref(null)
const loading = ref(true)
const actionLoading = ref(false)
const error = ref(null)

// Borrowing state
const userBorrowRecords = ref([]) // All user's borrow records for this book
const currentUserBorrow = ref(null) // Current user's active borrow
const currentBorrower = ref(null) // Who is currently borrowing (for display)

// Borrowing history (admin only)
const borrowHistory = ref([])
const historyLoading = ref(false)
const historyPagination = ref({
  currentPage: 1,
  totalPages: 0,
  totalRecords: 0,
  limit: 10
})

// Computed: Check if current user has borrowed this book
const hasUserBorrowed = computed(() => !!currentUserBorrow.value)

// Computed: Check if book is available to borrow
const isBookAvailable = computed(() => !currentBorrower.value)

// Fetch book details
const fetchBook = async () => {
  try {
    loading.value = true
    error.value = null

    const response = await fetch(`/api/books/${route.params.id}`, {
      headers: getAuthHeaders()
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Failed to fetch book')
    }

    book.value = data.data

    // Increment view count (no need to wait)
    fetch(`/api/books/${route.params.id}/view`, {
      method: 'POST'
    }).catch(() => {}) // Silently fail if view count fails

    // Check borrowing status
    await checkBorrowStatus()

  } catch (err) {
    error.value = err.message
    console.error('Failed to fetch book:', err)
  } finally {
    loading.value = false
  }
}

// Check if the book is currently borrowed (by fetching borrow history)
const checkBorrowStatus = async () => {
  try {
    // For admins: fetch borrow history which shows all borrows
    if (isAdmin.value) {
      await fetchBorrowHistory()
      
      // Check if there's an active borrow
      const activeBorrow = borrowHistory.value.find(b => b.status === 'active')
      if (activeBorrow) {
        currentBorrower.value = {
          borrowedBy: activeBorrow.user,
          dueDate: activeBorrow.dueDate
        }
      }
    } else {
      // For regular users: we need to check if they have an active borrow
      // We'll fetch this from the borrow history endpoint
      // Since regular users can't access borrow history, we'll track this differently
      
      // We can use the borrow history endpoint with user filter
      // OR we can try to borrow and catch the error
      // Let's use a simpler approach: store borrow state after borrow/return
      
      // For now, let's just set it to null and let borrow/return actions update it
      currentUserBorrow.value = null
      currentBorrower.value = null
    }

  } catch (err) {
    console.error('Error checking borrow status:', err)
  }
}

// Borrow book
const borrowBook = async () => {
  if (!confirm('Are you sure you want to borrow this book?')) return

  try {
    actionLoading.value = true

    const response = await fetch(`/api/books/${route.params.id}/borrow`, {
      method: 'POST',
      headers: {
        ...getAuthHeaders(),
        'Content-Type': 'application/json'
      }
    })

    const data = await response.json()

    if (!response.ok) {
      // Check if book is already borrowed
      if (response.status === 400 && data.borrowedBy) {
        currentBorrower.value = {
          borrowedBy: data.borrowedBy,
          dueDate: data.dueDate
        }
      }
      throw new Error(data.message || 'Failed to borrow book')
    }

    currentUserBorrow.value = data.data
    currentBorrower.value = null

    alert('Book borrowed successfully!')

  } catch (err) {
    alert(`Error: ${err.message}`)
  } finally {
    actionLoading.value = false
  }
}

// Return book
const returnBook = async () => {
  if (!confirm('Are you sure you want to return this book?')) return

  try {
    actionLoading.value = true

    const response = await fetch(`/api/books/${route.params.id}/return`, {
      method: 'POST',
      headers: {
        ...getAuthHeaders(),
        'Content-Type': 'application/json'
      }
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Failed to return book')
    }

    currentUserBorrow.value = null
    currentBorrower.value = null

    alert('Book returned successfully!')

    // Reload history if admin
    if (isAdmin.value) {
      await fetchBorrowHistory()
    }

  } catch (err) {
    alert(`Error: ${err.message}`)
  } finally {
    actionLoading.value = false
  }
}

// Fetch borrowing history (admin only)
const fetchBorrowHistory = async (page = 1) => {
  try {
    historyLoading.value = true

    const response = await fetch(
      `/api/books/${route.params.id}/borrow-history?page=${page}&limit=${historyPagination.value.limit}`,
      {
        headers: getAuthHeaders()
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Failed to fetch borrow history')
    }

    borrowHistory.value = data.data
    historyPagination.value = data.pagination

  } catch (err) {
    console.error('Failed to fetch borrow history:', err)
  } finally {
    historyLoading.value = false
  }
}

// Delete book (admin only)
const deleteBook = async () => {
  if (!confirm('Are you sure you want to delete this book? This action cannot be undone.')) return

  try {
    actionLoading.value = true

    const response = await fetch(`/api/books/${route.params.id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Failed to delete book')
    }

    alert('Book deleted successfully!')
    router.push('/books')

  } catch (err) {
    alert(`Error: ${err.message}`)
  } finally {
    actionLoading.value = false
  }
}

// Format date helper
const formatDate = (dateString) => {
  if (!dateString) return 'N/A'
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
}

// Format date with time
const formatDateTime = (dateString) => {
  if (!dateString) return 'N/A'
  return new Date(dateString).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

// Get status badge class
const getStatusBadgeClass = (status) => {
  switch (status) {
    case 'active': return 'bg-success'
    case 'returned': return 'bg-secondary'
    case 'overdue': return 'bg-danger'
    default: return 'bg-info'
  }
}

onMounted(async () => {
  await fetchBook()
})
</script>

<template>
  <div class="book-detail">
    <!-- Loading State -->
    <div v-if="loading" class="text-center py-5">
      <div class="spinner-border text-primary" role="status">
        <span class="visually-hidden">Loading...</span>
      </div>
      <p class="mt-3 text-muted">Loading book details...</p>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="alert alert-danger">
      <i class="bi bi-exclamation-triangle me-2"></i>{{ error }}
      <RouterLink to="/books" class="btn btn-sm btn-outline-danger ms-3">
        Back to Books
      </RouterLink>
    </div>

    <!-- Book Details -->
    <div v-else-if="book">
      <!-- Header with Actions -->
      <div class="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1>{{ book.title }}</h1>
          <p class="text-muted mb-0">by {{ book.author }}</p>
        </div>
        <div class="d-flex gap-2">
          <RouterLink to="/search" class="btn btn-outline-secondary">
            <i class="bi bi-arrow-left me-2"></i>Back
          </RouterLink>
          <template v-if="isAdmin">
            <RouterLink 
              :to="`/book/edit/${book._id}`" 
              class="btn btn-primary"
            >
              <i class="bi bi-pencil me-2"></i>Edit
            </RouterLink>
            <button 
              class="btn btn-danger" 
              @click="deleteBook"
              :disabled="actionLoading"
            >
              <i class="bi bi-trash me-2"></i>Delete
            </button>
          </template>
        </div>
      </div>

      <!-- Book Information Card -->
      <div class="row mb-4">
        <div class="col-md-4">
          <img 
            :src="book.coverImage" 
            :alt="book.title"
            class="img-fluid rounded shadow"
            style="width: 100%; max-height: 500px; object-fit: cover;"
          />
        </div>
        <div class="col-md-8">
          <div class="card">
            <div class="card-body">
              <h5 class="card-title">Book Information</h5>
              
              <table class="table table-borderless">
                <tbody>
                  <tr>
                    <th style="width: 150px;">ISBN</th>
                    <td>{{ book.isbn }}</td>
                  </tr>
                  <tr>
                    <th>Publisher</th>
                    <td>{{ book.publisher }}</td>
                  </tr>
                  <tr>
                    <th>Year</th>
                    <td>{{ book.year }}</td>
                  </tr>
                  <tr>
                    <th>Category</th>
                    <td><span class="badge bg-primary">{{ book.category }}</span></td>
                  </tr>
                  <tr>
                    <th>Location</th>
                    <td><span class="badge bg-secondary">{{ book.location }}</span></td>
                  </tr>
                  <tr>
                    <th>Views</th>
                    <td><i class="bi bi-eye me-2"></i>{{ book.viewCount || 0 }}</td>
                  </tr>
                  <tr v-if="book.isHighlighted">
                    <th>Featured</th>
                    <td><span class="badge bg-warning text-dark"><i class="bi bi-star-fill"></i> Featured Book</span></td>
                  </tr>
                </tbody>
              </table>

              <h6 class="mt-4">Description</h6>
              <p class="text-muted">{{ book.description }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Borrowing Information (Admin Only) -->
      <div v-if="isAdmin && currentBorrower" class="alert alert-warning mb-4">
        <h6 class="alert-heading">
          <i class="bi bi-info-circle me-2"></i>Currently Borrowed
        </h6>
        <p class="mb-0">
          This book is currently borrowed by 
          <strong>{{ currentBorrower.borrowedBy?.firstName }} {{ currentBorrower.borrowedBy?.lastName }}</strong>
          ({{ currentBorrower.borrowedBy?.email }})
          <br>
          Due date: <strong>{{ formatDate(currentBorrower.dueDate) }}</strong>
        </p>
      </div>

      <!-- Borrow/Return Actions (Normal Users) -->
      <div v-if="!isAdmin" class="card mb-4">
        <div class="card-body">
          <h5 class="card-title">Borrowing</h5>

          <!-- User has borrowed this book -->
          <div v-if="hasUserBorrowed">
            <div class="alert alert-info">
              <strong>You have borrowed this book</strong>
              <br>
              Borrow Date: {{ formatDate(currentUserBorrow.borrowDate) }}
              <br>
              Due Date: <strong>{{ formatDate(currentUserBorrow.dueDate) }}</strong>
            </div>
            <button 
              class="btn btn-warning" 
              @click="returnBook"
              :disabled="actionLoading"
            >
              <i class="bi bi-arrow-return-left me-2"></i>
              {{ actionLoading ? 'Processing...' : 'Return This Book' }}
            </button>
          </div>

          <!-- Book is borrowed by someone else -->
          <div v-else-if="!isBookAvailable">
            <div class="alert alert-warning">
              <strong>This book is currently unavailable</strong>
              <br>
              Expected return date: {{ formatDate(currentBorrower?.dueDate) }}
            </div>
          </div>

          <!-- Book is available -->
          <div v-else>
            <p class="text-muted">This book is available to borrow.</p>
            <button 
              class="btn btn-success" 
              @click="borrowBook"
              :disabled="actionLoading"
            >
              <i class="bi bi-book me-2"></i>
              {{ actionLoading ? 'Processing...' : 'Borrow This Book' }}
            </button>
          </div>
        </div>
      </div>

      <!-- Borrowing History (Admin Only) -->
      <div v-if="isAdmin" class="card">
        <div class="card-body">
          <h5 class="card-title mb-4">Borrowing History</h5>

          <!-- Loading -->
          <div v-if="historyLoading" class="text-center py-3">
            <div class="spinner-border spinner-border-sm" role="status">
              <span class="visually-hidden">Loading...</span>
            </div>
          </div>

          <!-- No Records -->
          <div v-else-if="borrowHistory.length === 0" class="text-center py-3 text-muted">
            <i class="bi bi-inbox" style="font-size: 3rem;"></i>
            <p class="mt-2">No borrowing history yet</p>
          </div>

          <!-- History Table -->
          <div v-else class="table-responsive">
            <table class="table table-hover">
              <thead>
                <tr>
                  <th>Borrower</th>
                  <th>Email</th>
                  <th>Borrow Date</th>
                  <th>Due Date</th>
                  <th>Return Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="record in borrowHistory" :key="record._id">
                  <td>
                    <strong>{{ record.user?.firstName }} {{ record.user?.lastName }}</strong>
                  </td>
                  <td>{{ record.user?.email || 'N/A' }}</td>
                  <td>{{ formatDate(record.borrowDate) }}</td>
                  <td>{{ formatDate(record.dueDate) }}</td>
                  <td>{{ formatDate(record.returnDate) }}</td>
                  <td>
                    <span class="badge" :class="getStatusBadgeClass(record.status)">
                      {{ record.status }}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>

            <!-- Pagination -->
            <nav v-if="historyPagination.totalPages > 1" class="mt-3">
              <ul class="pagination justify-content-center">
                <li class="page-item" :class="{ disabled: !historyPagination.hasPrevPage }">
                  <a 
                    class="page-link" 
                    href="#" 
                    @click.prevent="fetchBorrowHistory(historyPagination.currentPage - 1)"
                  >
                    Previous
                  </a>
                </li>
                <li class="page-item active">
                  <span class="page-link">
                    Page {{ historyPagination.currentPage }} of {{ historyPagination.totalPages }}
                  </span>
                </li>
                <li class="page-item" :class="{ disabled: !historyPagination.hasNextPage }">
                  <a 
                    class="page-link" 
                    href="#" 
                    @click.prevent="fetchBorrowHistory(historyPagination.currentPage + 1)"
                  >
                    Next
                  </a>
                </li>
              </ul>
              <p class="text-center text-muted">
                Total Records: {{ historyPagination.totalRecords }}
              </p>
            </nav>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.book-detail {
  animation: fadeIn 0.3s ease-in;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.table th {
  font-weight: 600;
  color: #495057;
}

.badge {
  font-size: 0.85rem;
  padding: 0.4em 0.8em;
}
</style>