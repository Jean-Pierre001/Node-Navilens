# AprilTag Voz (prototipo)

    npm install
    npm start        # http://localhost:3000

1. En `/` creá un lugar e imprimí su tag.
2. En `/reader` tocá "Iniciar cámara" y apuntá al tag.

La cámara solo funciona en `localhost` o por **HTTPS**. Desde el teléfono necesitás
publicar la app (por ejemplo en Render) o usar un túnel HTTPS.

Pendiente: paradas, colectivos con GPS, modo sin conexión, editar y borrar, otros idiomas.
El alta de lugares no tiene login: agregarlo antes de publicar.

El detector en `public/js/vendor` es de arenaxr/apriltag-js-standalone (BSD-3, ver LICENSE).
