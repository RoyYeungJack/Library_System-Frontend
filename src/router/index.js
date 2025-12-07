import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomePageView.vue'
import BooksView from '../views/BooksListView.vue'
import BookDetailView from '../views/BookDetailView.vue'
import AddBookView from '../views/AddBookView.vue'
import EditBookView from '../views/EditBookView.vue'
import SearchView from '../views/SearchView.vue'
import LoginView from '../views/LoginView.vue'
import UsersListView from '../views/UsersListView.vue'
import CreateUserView from '../views/UserCreateView.vue'
import EditUserView from '../views/UserEditView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView
    },
    {
      path: '/login',
      name: 'login',
      component: LoginView,
      meta: { requiresGuest: true }
    },
    {
      path: '/books',
      name: 'books',
      component: BooksView
    },
    {
      path: '/search',
      name: 'search',
      component: SearchView
    },
    {
      path: '/book/detail/:id',
      name: 'book-detail',
      component: BookDetailView
    },
    {
      path: '/book/add',
      name: 'add-book',
      component: AddBookView,
      meta: { requiresAuth: true, requiresAdmin: true }
    },
    {
      path: '/book/edit/:id',
      name: 'edit-book',
      component: EditBookView,
      meta: { requiresAuth: true, requiresAdmin: true }
    },
    {
      path: '/admin/users',
      name: 'users-list',
      component: UsersListView,
      meta: { requiresAuth: true, requiresAdmin: true }
    },
    {
      path: '/admin/users/create',
      name: 'create-user',
      component: CreateUserView,
      meta: { requiresAuth: true, requiresAdmin: true }
    },
    {
      path: '/admin/users/edit/:id',
      name: 'edit-user',
      component: EditUserView,
      meta: { requiresAuth: true, requiresAdmin: true }
    }
  ]
})

// Navigation guard - Fixed version
router.beforeEach((to, from, next) => {
  // Get auth state directly from localStorage
  const token = localStorage.getItem('token')
  const userStr = localStorage.getItem('user')
  const user = userStr ? JSON.parse(userStr) : null
  
  const isAuthenticated = !!token
  const isAdmin = user?.role === 'admin'

  // Redirect authenticated users away from login/register
  if (to.meta.requiresGuest && isAuthenticated) {
    return next('/')
  }

  // Require authentication
  if (to.meta.requiresAuth && !isAuthenticated) {
    return next('/login')
  }

  // Require admin access
  if (to.meta.requiresAdmin && !isAdmin) {
    return next('/')
  }

  next()
})

export default router