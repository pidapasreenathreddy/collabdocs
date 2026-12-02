
import { useEffect } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'

import {
  Bold,
  Italic,
  Underline,
  Heading1,
  Heading2,
  List,
  ListOrdered,
  Undo2,
  Redo2,
  Pilcrow,
  Strikethrough,
} from 'lucide-react'


function ToolbarButton({ icon: Icon, label, active, action }) {
  return (
    <button
      type="button"
      className={`toolbar-button ${active ? 'active' : ''}`}
      title={label}
      aria-label={label}
      aria-pressed={!!active}
      onMouseDown={(event) => event.preventDefault()}
      onClick={action}
    >
      <Icon size={18} />
    </button>
  )
}


export default function DocumentEditor({
  content,
  editable,
  onChange,
}) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3],
        },
        link: false,
      }),
    ],

    content,
    editable,

    shouldRerenderOnTransaction: true,

    editorProps: {
      attributes: {
        class: 'document-content',
        'aria-label': 'Document content',
      },
    },

    onUpdate: ({ editor }) => {
      onChange(editor.getJSON())
    },
  })

  useEffect(() => {
    if (editor) {
      editor.setEditable(editable, false)
    }
  }, [editor, editable])

  if (!editor) {
    return <div className="loading">Loading editor...</div>
  }

  return (
    <div className="editor-container">

      {editable && (
        <div className="editor-toolbar">

          <ToolbarButton
            icon={Undo2}
            label="Undo"
            action={() => editor.chain().focus().undo().run()}
          />

          <ToolbarButton
            icon={Redo2}
            label="Redo"
            action={() => editor.chain().focus().redo().run()}
          />

          <span className="toolbar-divider" />

          <ToolbarButton
            icon={Pilcrow}
            label="Normal text"
            active={editor.isActive('paragraph')}
            action={() =>
              editor.chain().focus().setParagraph().run()
            }
          />

          <ToolbarButton
            icon={Heading1}
            label="Heading 1"
            active={editor.isActive('heading', { level: 1 })}
            action={() =>
              editor.chain().focus()
                .toggleHeading({ level: 1 }).run()
            }
          />

          <ToolbarButton
            icon={Heading2}
            label="Heading 2"
            active={editor.isActive('heading', { level: 2 })}
            action={() =>
              editor.chain().focus()
                .toggleHeading({ level: 2 }).run()
            }
          />

          <span className="toolbar-divider" />

          <ToolbarButton
            icon={Bold}
            label="Bold"
            active={editor.isActive('bold')}
            action={() =>
              editor.chain().focus().toggleBold().run()
            }
          />

          <ToolbarButton
            icon={Italic}
            label="Italic"
            active={editor.isActive('italic')}
            action={() =>
              editor.chain().focus().toggleItalic().run()
            }
          />

          <ToolbarButton
            icon={Underline}
            label="Underline"
            active={editor.isActive('underline')}
            action={() =>
              editor.chain().focus().toggleUnderline().run()
            }
          />

          <ToolbarButton
            icon={Strikethrough}
            label="Strikethrough"
            active={editor.isActive('strike')}
            action={() =>
              editor.chain().focus().toggleStrike().run()
            }
          />

          <span className="toolbar-divider" />

          <ToolbarButton
            icon={List}
            label="Bulleted list"
            active={editor.isActive('bulletList')}
            action={() =>
              editor.chain().focus().toggleBulletList().run()
            }
          />

          <ToolbarButton
            icon={ListOrdered}
            label="Numbered list"
            active={editor.isActive('orderedList')}
            action={() =>
              editor.chain().focus().toggleOrderedList().run()
            }
          />

        </div>
      )}

      {!editable && (
        <div className="readonly-banner">
          View-only access — this document cannot be edited.
        </div>
      )}

      <div className="editor-workspace">
        <div className="document-paper">
          <EditorContent editor={editor} />
        </div>
      </div>

    </div>
  )
}
