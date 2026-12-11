# CV

`cv.html` is the source of `public/cv.pdf` (the site's "Download CV" file).
After editing it, regenerate the PDF with Chrome:

```sh
"C:/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --no-pdf-header-footer \
  --virtual-time-budget=8000 --print-to-pdf="public/cv.pdf" "file:///$(pwd)/cv/cv.html"
```
