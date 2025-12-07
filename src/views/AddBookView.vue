<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuth } from '@/composables/useAuth'  // ✅ Add this import

const router = useRouter()
const { getAuthHeaders } = useAuth()  // ✅ Add this

const categories = ref([])
const locations = ref([])
const loading = ref(false)
const errors = ref({})
const successMessage = ref('')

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

// Submit form
const handleSubmit = async () => {
  if (!validateForm()) {
    return
  }
  
  try {
    loading.value = true
    errors.value = {}
    successMessage.value = ''
    
    // ✅ Add auth headers
    const response = await fetch('/api/books', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders()  // ✅ This adds the Authorization header
      },
      body: JSON.stringify(formData.value)
    })
    
    const data = await response.json()
    
    if (data.success) {
      successMessage.value = 'Book added successfully!'
      
      // Redirect to book detail page after 1.5 seconds
      setTimeout(() => {
        router.push(`/book/detail/${data.data._id}`)
      }, 1500)
    } else {
      // Handle backend validation errors
      if (data.missingFields) {
        data.missingFields.forEach(field => {
          errors.value[field] = `${field} is required`
        })
      } else {
        errors.value.general = data.message || 'Failed to add book'
      }
    }
  } catch (err) {
    errors.value.general = 'Failed to add book. Please try again.'
    console.error('Error adding book:', err)
  } finally {
    loading.value = false
  }
}

// Reset form
const resetForm = () => {
  formData.value = {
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
  }
  errors.value = {}
  successMessage.value = ''
}

onMounted(() => {
  fetchCategories()
  fetchLocations()
})
</script>

<template>
  <div class="add-book">
    <div class="mb-4">
      <h1>Add New Book</h1>
      <p class="text-muted">Fill in the details to add a new book to the library</p>
    </div>

    <!-- Success Message -->
    <div v-if="successMessage" class="alert alert-success alert-dismissible fade show" role="alert">
      {{ successMessage }}
      <button type="button" class="btn-close" @click="successMessage = ''"></button>
    </div>

    <!-- General Error Message -->
    <div v-if="errors.general" class="alert alert-danger alert-dismissible fade show" role="alert">
      {{ errors.general }}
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
              <div class="d-flex gap-2">
                <button 
                  type="submit" 
                  class="btn btn-primary"
                  :disabled="loading"
                >
                  <span v-if="loading" class="spinner-border spinner-border-sm me-2"></span>
                  {{ loading ? 'Adding...' : 'Add Book' }}
                </button>
                <button 
                  type="button" 
                  class="btn btn-secondary"
                  @click="resetForm"
                  :disabled="loading"
                >
                  Reset Form
                </button>
                <RouterLink to="/books" class="btn btn-outline-secondary">
                  Cancel
                </RouterLink>
              </div>
            </div>
          </div>
        </form>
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
</style>