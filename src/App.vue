<script setup>
import { RouterLink, RouterView } from 'vue-router'
import { useAuth } from '@/composables/useAuth'

const { isAuthenticated, isAdmin, user, logout } = useAuth()
</script>

<template>
  <div id="app">
    <!-- Bootstrap Navbar -->
    <nav class="navbar navbar-expand-lg navbar-dark bg-dark">
      <div class="container-fluid">
        <RouterLink to="/" class="navbar-brand">
          📚 Online Library
        </RouterLink>
        
        <button 
          class="navbar-toggler" 
          type="button" 
          data-bs-toggle="collapse" 
          data-bs-target="#navbarNav"
        >
          <span class="navbar-toggler-icon"></span>
        </button>
        
        <div class="collapse navbar-collapse" id="navbarNav">
          <ul class="navbar-nav ms-auto">
            <li class="nav-item">
              <RouterLink to="/" class="nav-link">Home</RouterLink>
            </li>
            <li class="nav-item">
              <RouterLink to="/books" class="nav-link">Books</RouterLink>
            </li>
            <li class="nav-item">
              <RouterLink to="/search" class="nav-link">Search</RouterLink>
            </li>
            
            <!-- Admin Only Links -->
            <template v-if="isAdmin">
              <li class="nav-item">
                <RouterLink to="/book/add" class="nav-link">Add Book</RouterLink>
              </li>
              <li class="nav-item">
                <RouterLink to="/admin/users" class="nav-link">Users</RouterLink>
              </li>
            </template>
            
            <!-- Authentication -->
            <li v-if="!isAuthenticated" class="nav-item">
              <RouterLink to="/login" class="nav-link">Sign in</RouterLink>
            </li>
            <template v-else>
              <li class="nav-item">
                <span class="nav-link text-light">
                  {{ user.firstName || user.email }} ({{ user.role }})
                </span>
              </li>
              <li class="nav-item">
                <button @click="logout" class="nav-link btn btn-link">
                  Logout
                </button>
              </li>
            </template>
          </ul>
        </div>
      </div>
    </nav>
    
    <!-- Main Content -->
    <div class="container mt-4">
      <RouterView />
    </div>
  </div>
</template>

<style>
#app {
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
}

.nav-link.router-link-active {
  font-weight: bold;
  color: #fff !important;
}

.nav-link.btn-link {
  color: rgba(255, 255, 255, 0.75);
  text-decoration: none;
}

.nav-link.btn-link:hover {
  color: #fff;
}
</style>