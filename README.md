# install
npm install
npm install bootstrap@5.3.2
npm install @oruga-ui/oruga-next --save
npm run dev

# Find book id in azure
{ "title": { $regex: "name_of_book", $options: "i" } }

#------------------------------------------------------------------------

# home 
http://localhost:5173

# list books
http://localhost:5173/books

# search book
http://localhost:5173/search

# add book
http://localhost:5173/book/add

# detail book
http://localhost:5173/book/detail/id
http://localhost:5173/book/detail/69162213ab7817a55d044f89

# edit book
http://localhost:5173/book/edit/id
http://localhost:5173/book/edit/69162213ab7817a55d044f89

