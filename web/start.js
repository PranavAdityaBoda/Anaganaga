// Runs before the page is drawn. The opening words in index.html are only for the home page,
// so a link to a book or another page hides them.
if (/^#\/./.test(location.hash)) document.documentElement.classList.add('elsewhere')
