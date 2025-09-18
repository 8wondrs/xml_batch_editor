document.getElementById('processButton').addEventListener('click', () => processFiles());
document.getElementById('downloadButton').addEventListener('click', () => downloadZip());

let editedFiles = [];

function processFiles() {
  const fileInput = document.getElementById('fileInput');
  const landCodeValue = document.getElementById('landCodeValue').value.trim(); // Отримання введення користувача для LandCode
  const log = document.getElementById('log');
  log.value = 'Обробка файлів...\n';
  editedFiles = []; // Очистка попередніх результатів

  if (fileInput.files.length === 0) {
    log.value += 'Файли не вибрано.\n';
    return;
  }

  Array.from(fileInput.files).forEach(file => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(reader.result, 'application/xml');

        // Витягування кадастрового номера та зони з імені файлу
        const filename = file.name;
        const cadastralNumber = filename.substring(0, 10); // Перші 10 символів для CadastralZoneNumber
        const cadastralZone = filename.substring(10, 12); // 11-й і 12-й символи для CadastralZone

        // Перевірка існування старого формату (<KOATUU> і <CadastralZoneNumber>)
        const koatuuNode = xmlDoc.getElementsByTagName('KOATUU')[0];
        const cadastralZoneNumberNode = xmlDoc.getElementsByTagName('CadastralZoneNumber')[0];

        if (koatuuNode && cadastralZoneNumberNode) {
          // Витягування старих значень KOATUU і CadastralZoneNumber
          const oldKOATUU = koatuuNode.textContent;
          const oldCadastralZoneNumber = cadastralZoneNumberNode.textContent;

          // Оновлення <CadastralZoneNumber> до нового формату
          cadastralZoneNumberNode.textContent = `${oldKOATUU}:${oldCadastralZoneNumber}`;

          // Створення та додавання <CadastralUnit> з <CadastralZone>
          const cadastralUnit = xmlDoc.createElement('CadastralUnit');
          const newCadastralZone = xmlDoc.createElement('CadastralZone');
          newCadastralZone.textContent = cadastralZone;
          cadastralUnit.appendChild(newCadastralZone);

          // Вставка <CadastralUnit> після елемента <CadastralZoneNumber>
          const root = xmlDoc.documentElement;
          root.appendChild(cadastralUnit);

          // Видалення старого вузла <KOATUU>
          koatuuNode.parentNode.removeChild(koatuuNode);
        } else {
          // Якщо старий формат не існує, діємо як для нових файлів
          // Додавання нового CadastralZoneInfo з CadastralZoneNumber
          const cadastralZoneInfo = xmlDoc.createElement('CadastralZoneInfo');
          const cadastralZoneNumberElement = xmlDoc.createElement('CadastralZoneNumber');
          cadastralZoneNumberElement.textContent = `${cadastralNumber}:${cadastralZone}`;
          cadastralZoneInfo.appendChild(cadastralZoneNumberElement);

          // Вставка <CadastralZoneInfo> на початок документа
          const root = xmlDoc.documentElement;
          root.insertBefore(cadastralZoneInfo, root.firstChild);

          // Створення та додавання <CadastralUnit> з CadastralZone
          const cadastralUnit = xmlDoc.createElement('CadastralUnit');
          const newCadastralZone = xmlDoc.createElement('CadastralZone');
          newCadastralZone.textContent = cadastralZone;
          cadastralUnit.appendChild(newCadastralZone);

          // Вставка <CadastralUnit> після <CadastralZoneInfo>
          root.appendChild(cadastralUnit);
        }

        // Зміна тега LandCode (якщо користувач ввів значення)
        if (landCodeValue) {
          const landCodeNodes = xmlDoc.getElementsByTagName('LandCode');
          for (let node of landCodeNodes) {
            node.textContent = landCodeValue; // Встановлення нового значення для LandCode
          }
        }

        const serializer = new XMLSerializer();
        const editedXML = serializer.serializeToString(xmlDoc);

        // Збереження відредагованого файлу в пам'яті
        editedFiles.push({ name: file.name, content: editedXML });
        log.value += `${file.name} оброблено успішно.\n`;
      } catch (error) {
        log.value += `Помилка обробки ${file.name}: ${error.message}\n`;
      }
    };
    reader.readAsText(file);
  });

  document.getElementById('downloadButton').disabled = false;
}

function downloadZip() {
  const zip = new JSZip();
  editedFiles.forEach(file => {
    zip.file(file.name, file.content);
  });

  // Генерація ZIP-файлу і запуск завантаження
  zip.generateAsync({ type: 'blob' }).then(function (content) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(content);
    link.download = 'edited_files.zip'; // Ім'я архіву
    link.click();

    // Очистка лог після завантаження
    document.getElementById('log').value = '';
  });
}
