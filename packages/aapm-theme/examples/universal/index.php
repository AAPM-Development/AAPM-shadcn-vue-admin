<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>AAPM di PHP</title>
  <link rel="stylesheet" href="./aapm/aapm-tokens.css">
  <link rel="stylesheet" href="./aapm/aapm-web.css">
  <script src="./aapm/aapm-web.js" defer></script>
</head>
<body>
  <main class="aapm-web-card">
    <h1>AAPM di PHP</h1>
    <?php
    // Render only fixed, trusted snippets distributed by AAPM. Never read a request parameter as a file path.
    readfile(__DIR__ . '/aapm/web/tabs.html');
    readfile(__DIR__ . '/aapm/web/dialog.html');
    ?>
  </main>
</body>
</html>
