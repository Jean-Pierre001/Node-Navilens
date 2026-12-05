
document.addEventListener('DOMContentLoaded', () => {
  const backgrounds = [
    'img1.png',
    'img2.png',
    'img3.png',
    'img4.png'
  ]

  const preview = document.getElementById('tag-preview')
  const selector = document.getElementById('background-selector')

  const previous = document.getElementById('bg-prev')
  const next = document.getElementById('bg-next')

  if (!preview || !selector || !previous || !next) return

  let currentIndex = 0

  // =========================================================
  // BACKGROUND IMAGE
  // =========================================================

  const backgroundImage = document.createElement('img')

  backgroundImage.className = 'tag-preview-image'
  backgroundImage.alt = 'Fondo seleccionado'

  preview.prepend(backgroundImage)

  // =========================================================
  // SELECT BACKGROUND
  // =========================================================

  function selectBackground(index) {
    currentIndex = (index + backgrounds.length) % backgrounds.length

    const filename = encodeURIComponent(backgrounds[currentIndex])

    backgroundImage.src = `/images/backgrounds/${filename}`

    selector.querySelectorAll('.background-option').forEach((button, i) => {
      button.classList.toggle('active', i === currentIndex)
    })
  }

  // =========================================================
  // CREATE BACKGROUND OPTIONS
  // =========================================================

  backgrounds.forEach((filename, index) => {
    const button = document.createElement('button')

    button.type = 'button'
    button.className = 'background-option'
    button.setAttribute('aria-label', `Seleccionar fondo ${index + 1}`)

    const image = document.createElement('img')

    image.src = `/images/backgrounds/${encodeURIComponent(filename)}`
    image.alt = `Fondo ${index + 1}`
    image.loading = 'lazy'

    button.appendChild(image)

    button.addEventListener('click', () => {
      selectBackground(index)
    })

    selector.appendChild(button)
  })

  // =========================================================
  // NAVIGATION
  // =========================================================

  previous.addEventListener('click', () => {
    selectBackground(currentIndex - 1)
  })

  next.addEventListener('click', () => {
    selectBackground(currentIndex + 1)
  })

  // =========================================================
  // INITIAL BACKGROUND
  // =========================================================

  if (backgrounds.length > 0) {
    selectBackground(0)
  }
})
