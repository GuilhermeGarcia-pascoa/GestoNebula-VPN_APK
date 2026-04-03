# Binários Nebula

Copie aqui o **`nebula-cert.exe`** da release oficial do Nebula para Windows (mesma arquitetura do PC, normalmente `windows-amd64`).

- **Download:** [https://github.com/slackhq/nebula/releases](https://github.com/slackhq/nebula/releases)  
- Extraia o ZIP e copie o ficheiro `nebula-cert.exe` para esta pasta com o nome **`nebula-cert.exe`**.

Em desenvolvimento (`npm run dev`), o gestor usa automaticamente este caminho se existir.

**Antes de gerar o instalador** (`npm run electron:dist`), coloque o ficheiro aqui para o instalador incluir o executável em `resources/nebula-cert.exe`.

O ficheiro `.exe` está no `.gitignore` para não submeter binários grandes ao Git.
