<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuth } from '@/composables/useAuth'  // ✅ Add this import

const route = useRoute()
const router = useRouter()
const { getAuthHeaders } = useAuth()  // ✅ Add this

const categories = ref([])
const locations = ref([])
const loading = ref(false)
const loadingData = ref(true)
const errors = ref({})
const successMessage = ref('')
const showDeleteModal = ref(false)
const deleting = ref(false)

// Form data
const formData = ref({
  title: '',
  description: '',
  coverImage: '',
  author: '',
  isbn: '',
  publisher: '',
  year: new Date().getFullYear(),
  category: '',
  location: '',
  isHighlighted: false
})

// Fetch book details
const fetchBookDetails = async () => {
  try {
    // ✅ Add auth headers
    const response = await fetch(`/api/books/${route.params.id}`, {
      headers: getAuthHeaders()
    })
    const data = await response.json()
    
    if (data.success) {
      // Pre-fill form with existing data
      formData.value = {
        title: data.data.title,
        description: data.data.description,
        coverImage: data.data.coverImage,
        author: data.data.author,
        isbn: data.data.isbn,
        publisher: data.data.publisher,
        year: data.data.year,
        category: data.data.category,
        location: data.data.location,
        isHighlighted: data.data.isHighlighted || false
      }
    } else {
      errors.value.general = 'Book not found'
    }
  } catch (err) {
    errors.value.general = 'Failed to load book details'
    console.error('Error fetching book:', err)
  } finally {
    loadingData.value = false
  }
}

// Fetch categories from backend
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

// Fetch locations from backend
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

// Validate form
const validateForm = () => {
  errors.value = {}
  
  if (!formData.value.title.trim()) {
    errors.value.title = 'Title is required'
  }
  
  if (!formData.value.description.trim()) {
    errors.value.description = 'Description is required'
  }
  
  if (!formData.value.coverImage.trim()) {
    errors.value.coverImage = 'Cover image URL is required'
  }
  
  if (!formData.value.author.trim()) {
    errors.value.author = 'Author is required'
  }
  
  if (!formData.value.isbn.trim()) {
    errors.value.isbn = 'ISBN is required'
  }
  
  if (!formData.value.publisher.trim()) {
    errors.value.publisher = 'Publisher is required'
  }
  
  if (!formData.value.year) {
    errors.value.year = 'Year is required'
  } else {
    const year = parseInt(formData.value.year)
    if (isNaN(year) || year < 1000 || year > new Date().getFullYear() + 1) {
      errors.value.year = `Year must be between 1000 and ${new Date().getFullYear() + 1}`
    }
  }
  
  if (!formData.value.category) {
    errors.value.category = 'Category is required'
  }
  
  if (!formData.value.location) {
    errors.value.location = 'Location is required'
  }
  
  return Object.keys(errors.value).length === 0
}

// Submit form (update book)
const handleSubmit = async () => {
  if (!validateForm()) {
    return
  }
  
  try {
    loading.value = true
    errors.value = {}
    successMessage.value = ''
    
    // ✅ Add auth headers
    const response = await fetch(`/api/books/${route.params.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders()  // ✅ Add this
      },
      body: JSON.stringify(formData.value)
    })
    
    const data = await response.json()
    
    if (data.success) {
      successMessage.value = 'Book updated successfully!'
      
      // Scroll to top to show success message
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } else {
      // Handle backend validation errors
      if (data.missingFields) {
        data.missingFields.forEach(field => {
          errors.value[field] = `${field} is required`
        })
      } else {
        errors.value.general = data.message || 'Failed to update book'
      }
    }
  } catch (err) {
    errors.value.general = 'Failed to update book. Please try again.'
    console.error('Error updating book:', err)
  } finally {
    loading.value = false
  }
}

// Delete book
const handleDelete = async () => {
  try {
    deleting.value = true
    
    // ✅ Add auth headers
    const response = await fetch(`/api/books/${route.params.id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()  // ✅ Add this
    })
    
    const data = await response.json()
    
    if (data.success) {
      // Redirect to books list after successful deletion
      router.push('/books')
    } else {
      errors.value.general = data.message || 'Failed to delete book'
      showDeleteModal.value = false
    }
  } catch (err) {
    errors.value.general = 'Failed to delete book. Please try again.'
    console.error('Error deleting book:', err)
    showDeleteModal.value = false
  } finally {
    deleting.value = false
  }
}

// Show delete confirmation
const confirmDelete = () => {
  showDeleteModal.value = true
}

// Cancel delete
const cancelDelete = () => {
  showDeleteModal.value = false
}

onMounted(async () => {
  await Promise.all([
    fetchBookDetails(),
    fetchCategories(),
    fetchLocations()
  ])
})
</script>

<template>
  <div class="edit-book">
    <!-- Loading State -->
    <div v-if="loadingData" class="text-center py-5">
      <div class="spinner-border" role="status">
        <span class="visually-hidden">Loading...</span>
      </div>
      <p class="mt-3">Loading book details...</p>
    </div>

    <!-- Main Content -->
    <div v-else>
      <div class="mb-4">
        <h1>Edit Book</h1>
        <p class="text-muted">Update the book information or delete the book</p>
      </div>

      <!-- Success Message -->
      <div v-if="successMessage" class="alert alert-success alert-dismissible fade show" role="alert">
        <i class="bi bi-check-circle me-2"></i>{{ successMessage }}
        <button type="button" class="btn-close" @click="successMessage = ''"></button>
      </div>

      <!-- General Error Message -->
      <div v-if="errors.general" class="alert alert-danger alert-dismissible fade show" role="alert">
        <i class="bi bi-exclamation-triangle me-2"></i>{{ errors.general }}
        <button type="button" class="btn-close" @click="delete errors.general"></button>
      </div>

      <!-- Form -->
      <div class="card">
        <div class="card-body">
          <form @submit.prevent="handleSubmit">
            <div class="row g-3">
              <!-- Title -->
              <div class="col-md-6">
                <label for="title" class="form-label">Title <span class="text-danger">*</span></label>
                <input
                  id="title"
                  v-model="formData.title"
                  type="text"
                  class="form-control"
                  :class="{ 'is-invalid': errors.title }"
                  placeholder="Enter book title"
                />
                <div v-if="errors.title" class="invalid-feedback">
                  {{ errors.title }}
                </div>
              </div>

              <!-- Author -->
              <div class="col-md-6">
                <label for="author" class="form-label">Author <span class="text-danger">*</span></label>
                <input
                  id="author"
                  v-model="formData.author"
                  type="text"
                  class="form-control"
                  :class="{ 'is-invalid': errors.author }"
                  placeholder="Enter author name"
                />
                <div v-if="errors.author" class="invalid-feedback">
                  {{ errors.author }}
                </div>
              </div>

              <!-- Description -->
              <div class="col-12">
                <label for="description" class="form-label">Description <span class="text-danger">*</span></label>
                <textarea
                  id="description"
                  v-model="formData.description"
                  class="form-control"
                  :class="{ 'is-invalid': errors.description }"
                  rows="4"
                  placeholder="Enter book description"
                ></textarea>
                <div v-if="errors.description" class="invalid-feedback">
                  {{ errors.description }}
                </div>
              </div>

              <!-- Cover Image URL -->
              <div class="col-12">
                <label for="coverImage" class="form-label">Cover Image URL <span class="text-danger">*</span></label>
                <input
                  id="coverImage"
                  v-model="formData.coverImage"
                  type="url"
                  class="form-control"
                  :class="{ 'is-invalid': errors.coverImage }"
                  placeholder="https://example.com/image.jpg"
                />
                <div v-if="errors.coverImage" class="invalid-feedback">
                  {{ errors.coverImage }}
                </div>
                <div v-if="formData.coverImage" class="mt-2">
                  <img 
                    :src="formData.coverImage" 
                    alt="Preview" 
                    class="img-thumbnail"
                    style="max-height: 200px;"
                    @error="errors.coverImage = 'Invalid image URL'"
                  />
                </div>
              </div>

              <!-- ISBN -->
              <div class="col-md-6">
                <label for="isbn" class="form-label">ISBN <span class="text-danger">*</span></label>
                <input
                  id="isbn"
                  v-model="formData.isbn"
                  type="text"
                  class="form-control"
                  :class="{ 'is-invalid': errors.isbn }"
                  placeholder="Enter ISBN"
                />
                <div v-if="errors.isbn" class="invalid-feedback">
                  {{ errors.isbn }}
                </div>
              </div>

              <!-- Publisher -->
              <div class="col-md-6">
                <label for="publisher" class="form-label">Publisher <span class="text-danger">*</span></label>
                <input
                  id="publisher"
                  v-model="formData.publisher"
                  type="text"
                  class="form-control"
                  :class="{ 'is-invalid': errors.publisher }"
                  placeholder="Enter publisher name"
                />
                <div v-if="errors.publisher" class="invalid-feedback">
                  {{ errors.publisher }}
                </div>
              </div>

              <!-- Year -->
              <div class="col-md-4">
                <label for="year" class="form-label">Year <span class="text-danger">*</span></label>
                <input
                  id="year"
                  v-model="formData.year"
                  type="number"
                  class="form-control"
                  :class="{ 'is-invalid': errors.year }"
                  :min="1000"
                  :max="new Date().getFullYear() + 1"
                />
                <div v-if="errors.year" class="invalid-feedback">
                  {{ errors.year }}
                </div>
              </div>

              <!-- Category -->
              <div class="col-md-4">
                <label for="category" class="form-label">Category <span class="text-danger">*</span></label>
                <select
                  id="category"
                  v-model="formData.category"
                  class="form-select"
                  :class="{ 'is-invalid': errors.category }"
                >
                  <option value="">Select category</option>
                  <option v-for="category in categories" :key="category" :value="category">
                    {{ category }}
                  </option>
                </select>
                <div v-if="errors.category" class="invalid-feedback">
                  {{ errors.category }}
                </div>
              </div>

              <!-- Location -->
              <div class="col-md-4">
                <label for="location" class="form-label">Location <span class="text-danger">*</span></label>
                <select
                  id="location"
                  v-model="formData.location"
                  class="form-select"
                  :class="{ 'is-invalid': errors.location }"
                >
                  <option value="">Select location</option>
                  <option v-for="location in locations" :key="location" :value="location">
                    {{ location }}
                  </option>
                </select>
                <div v-if="errors.location" class="invalid-feedback">
                  {{ errors.location }}
                </div>
              </div>

              <!-- Is Highlighted -->
              <div class="col-12">
                <div class="form-check">
                  <input
                    id="isHighlighted"
                    v-model="formData.isHighlighted"
                    type="checkbox"
                    class="form-check-input"
                  />
                  <label for="isHighlighted" class="form-check-label">
                    Mark as highlighted (will appear in featured carousel)
                  </label>
                </div>
              </div>

              <!-- Buttons -->
              <div class="col-12">
                <div class="d-flex gap-2 flex-wrap">
                  <button 
                    type="submit" 
                    class="btn btn-primary"
                    :disabled="loading"
                  >
                    <span v-if="loading" class="spinner-border spinner-border-sm me-2"></span>
                    {{ loading ? 'Updating...' : 'Update Book' }}
                  </button>
                  <button 
                    type="button" 
                    class="btn btn-danger"
                    @click="confirmDelete"
                    :disabled="loading || deleting"
                  >
                    Delete Book
                  </button>
                  <RouterLink :to="`/book/detail/${route.params.id}`" class="btn btn-outline-secondary">
                    Cancel
                  </RouterLink>
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>

    <!-- Delete Confirmation Modal -->
    <div 
      v-if="showDeleteModal" 
      class="modal fade show d-block" 
      tabindex="-1"
      style="background-color: rgba(0,0,0,0.5);"
    >
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Confirm Delete</h5>
            <button 
              type="button" 
              class="btn-close" 
              @click="cancelDelete"
              :disabled="deleting"
            ></button>
          </div>
          <div class="modal-body">
            <p>Are you sure you want to delete this book?</p>
            <p class="text-muted mb-0">
              <strong>{{ formData.title }}</strong> by {{ formData.author }}
            </p>
            <p class="text-danger mt-3 mb-0">
              <small>This action cannot be undone.</small>
            </p>
          </div>
          <div class="modal-footer">
            <button 
              type="button" 
              class="btn btn-secondary" 
              @click="cancelDelete"
              :disabled="deleting"
            >
              Cancel
            </button>
            <button 
              type="button" 
              class="btn btn-danger" 
              @click="handleDelete"
              :disabled="deleting"
            >
              <span v-if="deleting" class="spinner-border spinner-border-sm me-2"></span>
              {{ deleting ? 'Deleting...' : 'Delete Book' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.form-label {
  font-weight: 500;
}

.text-danger {
  font-weight: bold;
}

.modal.show {
  display: block;
}
</style>