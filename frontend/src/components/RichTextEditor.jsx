// src/components/RichTextEditor.jsx
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import { Table } from '@tiptap/extension-table';
import { TableRow } from '@tiptap/extension-table-row';
import { TableHeader } from '@tiptap/extension-table-header';
import { TableCell } from '@tiptap/extension-table-cell';
import { common, createLowlight } from 'lowlight';

const lowlight = createLowlight(common);

const MenuBar = ({ editor }) => {
  if (!editor) {
    return null;
  }

  const addImage = () => {
    const url = window.prompt('URL изображения:');
    if (url) {
      editor.chain().focus().setImage({ src: url }).run();
    }
  };

  const setLink = () => {
    const url = window.prompt('URL:');
    if (url === null) {
      return;
    }
    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  };

  const addTable = () => {
    const rows = parseInt(window.prompt('Количество строк:', '3')) || 3;
    const cols = parseInt(window.prompt('Количество столбцов:', '3')) || 3;

    editor.chain().focus().insertTable({
      rows: Math.max(1, Math.min(rows, 10)),
      cols: Math.max(1, Math.min(cols, 10)),
      withHeaderRow: true
    }).run();
  };

  const deleteTable = () => {
    editor.chain().focus().deleteTable().run();
  };

  const addColumn = () => {
    editor.chain().focus().addColumnAfter().run();
  };

  const deleteColumn = () => {
    editor.chain().focus().deleteColumn().run();
  };

  const addRow = () => {
    editor.chain().focus().addRowAfter().run();
  };

  const deleteRow = () => {
    editor.chain().focus().deleteRow().run();
  };

  return (
    <div style={{
      display: 'flex',
      flexWrap: 'nowrap',
      gap: '4px',
      padding: '8px',
      border: '1px solid #e2e8f0',
      borderRadius: '8px 8px 0 0',
      backgroundColor: '#f8fafc',
      overflowX: 'auto',
      alignItems: 'center'
    }}>
      {/* Стили текста - компактные иконки */}
      <button
        onClick={() => editor.chain().focus().toggleBold().run()}
        className={`btn-sm ${editor.isActive('bold') ? 'btn-active' : ''}`}
        type="button"
        title="Жирный"
      >
        <strong>B</strong>
      </button>

      <button
        onClick={() => editor.chain().focus().toggleItalic().run()}
        className={`btn-sm ${editor.isActive('italic') ? 'btn-active' : ''}`}
        type="button"
        title="Курсив"
      >
        <em>I</em>
      </button>

      <button
        onClick={() => editor.chain().focus().toggleUnderline().run()}
        className={`btn-sm ${editor.isActive('underline') ? 'btn-active' : ''}`}
        type="button"
        title="Подчеркивание"
      >
        <u>U</u>
      </button>

      <button
        onClick={() => editor.chain().focus().toggleStrike().run()}
        className={`btn-sm ${editor.isActive('strike') ? 'btn-active' : ''}`}
        type="button"
        title="Зачеркивание"
      >
        <s>S</s>
      </button>

      <div style={{ width: '1px', height: '24px', backgroundColor: '#cbd5e0', margin: '0 4px' }}></div>

      {/* Заголовки - увеличенный select */}
      <select
        onChange={(e) => {
          const level = parseInt(e.target.value);
          if (level === 0) {
            editor.chain().focus().setParagraph().run();
          } else if (level === -1) {
            editor.chain().focus().toggleCodeBlock().run();
          } else {
            editor.chain().focus().toggleHeading({ level }).run();
          }
        }}
        className="btn-sm"
        style={{
          minWidth: '180px', // Увеличили ширину с 140px до 180px
          padding: '6px 10px', // Увеличили паддинги
          fontSize: '14px', // Увеличили размер шрифта
          height: '32px', // Увеличили высоту
          border: '1px solid #cbd5e0',
          borderRadius: '6px',
          backgroundColor: 'white',
          cursor: 'pointer'
        }}
        title="Стиль текста"
      >
        <option value="0">Обычный текст</option>
        <option value="1">Заголовок 1 (H1)</option>
        <option value="2">Заголовок 2 (H2)</option>
        <option value="3">Заголовок 3 (H3)</option>
        <option value="-1">Блок кода</option>
      </select>

      <div style={{ width: '1px', height: '24px', backgroundColor: '#cbd5e0', margin: '0 4px' }}></div>

      {/* Выравнивание - иконки */}
      <button
        onClick={() => editor.chain().focus().setTextAlign('left').run()}
        className={`btn-sm ${editor.isActive({ textAlign: 'left' }) ? 'btn-active' : ''}`}
        type="button"
        title="Выравнивание по левому краю"
      >
        ⬅
      </button>

      <button
        onClick={() => editor.chain().focus().setTextAlign('center').run()}
        className={`btn-sm ${editor.isActive({ textAlign: 'center' }) ? 'btn-active' : ''}`}
        type="button"
        title="Выравнивание по центру"
      >
        ↔
      </button>

      <button
        onClick={() => editor.chain().focus().setTextAlign('right').run()}
        className={`btn-sm ${editor.isActive({ textAlign: 'right' }) ? 'btn-active' : ''}`}
        type="button"
        title="Выравнивание по правому краю"
      >
        ➡
      </button>

      <div style={{ width: '1px', height: '24px', backgroundColor: '#cbd5e0', margin: '0 4px' }}></div>

      {/* Списки - компактные кнопки */}
      <button
        onClick={() => editor.chain().focus().toggleBulletList().run()}
        className={`btn-sm ${editor.isActive('bulletList') ? 'btn-active' : ''}`}
        type="button"
        title="Маркированный список"
      >
        •
      </button>

      <button
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
        className={`btn-sm ${editor.isActive('orderedList') ? 'btn-active' : ''}`}
        type="button"
        title="Нумерованный список"
      >
        1.
      </button>

      <button
        onClick={() => editor.chain().focus().toggleCodeBlock().run()}
        className={`btn-sm ${editor.isActive('codeBlock') ? 'btn-active' : ''}`}
        type="button"
        title="Блок кода"
      >
        {'</>'}
      </button>

      <div style={{ width: '1px', height: '24px', backgroundColor: '#cbd5e0', margin: '0 4px' }}></div>

      {/* Таблицы - новые кнопки */}
      <button
        onClick={addTable}
        className={`btn-sm ${editor.isActive('table') ? 'btn-active' : ''}`}
        type="button"
        title="Вставить таблицу"
      >
        📊
      </button>

      {editor.isActive('table') && (
        <>
          <button
            onClick={addColumn}
            className="btn-sm"
            type="button"
            title="Добавить столбец"
          >
            ➕📋
          </button>

          <button
            onClick={deleteColumn}
            className="btn-sm"
            type="button"
            title="Удалить столбец"
          >
            ➖📋
          </button>

          <button
            onClick={addRow}
            className="btn-sm"
            type="button"
            title="Добавить строку"
          >
            ➕📄
          </button>

          <button
            onClick={deleteRow}
            className="btn-sm"
            type="button"
            title="Удалить строку"
          >
            ➖📄
          </button>

          <button
            onClick={deleteTable}
            className="btn-sm"
            type="button"
            title="Удалить таблицу"
          >
            🗑️📊
          </button>
        </>
      )}

      <div style={{ width: '1px', height: '24px', backgroundColor: '#cbd5e0', margin: '0 4px' }}></div>

      {/* Дополнительные функции */}
      <button onClick={setLink} className="btn-sm" type="button" title="Вставить ссылку">
        🔗
      </button>

      <button onClick={addImage} className="btn-sm" type="button" title="Вставить изображение">
        🖼
      </button>

      <button onClick={() => editor.chain().focus().undo().run()} className="btn-sm" type="button" title="Отменить">
        ↩
      </button>

      <button onClick={() => editor.chain().focus().redo().run()} className="btn-sm" type="button" title="Повторить">
        ↪
      </button>
    </div>
  );
};

const StylePreview = () => {
  return (
    <div style={{
      padding: '12px 16px',
      borderBottom: '1px solid #e2e8f0',
      backgroundColor: '#f8fafc',
      fontSize: '14px',
      color: '#64748b'
    }}>
      <strong style={{ marginRight: '16px' }}>Предпросмотр:</strong>
      <span style={{ marginRight: '12px', fontSize: '24px', fontWeight: 'bold' }}>H1</span>
      <span style={{ marginRight: '12px', fontSize: '20px', fontWeight: 'bold' }}>H2</span>
      <span style={{ marginRight: '12px', fontSize: '18px', fontWeight: 'bold' }}>H3</span>
      <span style={{ marginRight: '12px', fontWeight: 'bold' }}>Жирный</span>
      <span style={{ marginRight: '12px', fontStyle: 'italic' }}>Курсив</span>
      <span style={{ marginRight: '12px', textDecoration: 'underline' }}>Подчеркивание</span>
      <span style={{
        marginRight: '12px',
        backgroundColor: '#f1f5f9',
        padding: '2px 6px',
        borderRadius: '4px',
        fontFamily: 'monospace',
        border: '1px solid #e2e8f0'
      }}>
        Код
      </span>
      <span style={{
        marginRight: '12px',
        backgroundColor: '#f1f5f9',
        padding: '2px 6px',
        borderRadius: '4px',
        border: '1px solid #e2e8f0'
      }}>
        📊 Таблица
      </span>
    </div>
  );
};

const RichTextEditor = ({ value, onChange, placeholder = "Введите текст..." }) => {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      Image,
      Link.configure({
        openOnClick: false,
      }),
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      CodeBlockLowlight.configure({
        lowlight,
        defaultLanguage: null,
      }),
      Table.configure({
        resizable: true,
      }),
      TableRow,
      TableHeader,
      TableCell,
    ],
    content: value,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    editorProps: {
      attributes: {
        class: 'prose prose-sm sm:prose lg:prose-lg xl:prose-2xl mx-auto focus:outline-none',
        style: 'min-height: 300px;',
      },
    },
  });

  return (
    <div style={{
      border: '1px solid #e2e8f0',
      borderRadius: '8px',
      marginBottom: '1rem'
    }}>
      <StylePreview />
      <MenuBar editor={editor} />
      <EditorContent
        editor={editor}
        style={{
          minHeight: '300px',
          padding: '16px',
          fontSize: '16px',
          lineHeight: '1.6'
        }}
      />
    </div>
  );
};

export default RichTextEditor;