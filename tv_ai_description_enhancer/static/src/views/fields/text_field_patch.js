import { patch } from "@web/core/utils/patch";
import { TextField } from "@web/views/fields/text/text_field";
import { CharField } from "@web/views/fields/char/char_field";
import { HtmlField } from "@html_editor/fields/html_field";
import { useService } from "@web/core/utils/hooks";
import { AiCopywriterDialog } from "@tv_ai_description_enhancer/components/ai_copywriter_dialog/ai_copywriter_dialog";
import { onMounted, onPatched, onWillUnmount, proxy } from "@odoo/owl";

// Helper function to get text content from input or contenteditable element
function getElementText(element) {
    if (!element) {
        return "";
    }
    return ("value" in element ? element.value : element.textContent) || "";
}

// Helper function to clean HTML tags and HTML entities (like &nbsp;)
function cleanHtmlText(html) {
    if (!html) {
        return "";
    }
    const str = typeof html === "string" ? html : html.toString();
    return str
        .replace(/<[^>]*>/g, "") // remove HTML tags
        .replace(/&nbsp;/gi, "") // remove &nbsp;
        .replace(/&#160;/gi, "") // remove &#160;
        .replace(/ /g, "") // remove non-breaking spaces
        .trim();
}

/**
 * Listen to the typing in the field editable element, so the AI button is
 * shown/hidden while typing (before the value is committed to the record).
 *
 * Since Odoo 20 (OWL 3) components have no `el`: the editable element is given
 * by `getEditableElement` (the field's own ref / editor).
 */
function useAiButtonBehavior(component, getEditableElement) {
    component.aiState = proxy({
        typedLength: 0,
    });
    let listenedEl = null;
    let cleanup = null;

    component._aiSetupListener = () => {
        const editableEl = getEditableElement();
        if (editableEl === listenedEl) {
            return;
        }
        cleanup?.();
        cleanup = null;
        listenedEl = editableEl;
        if (!editableEl) {
            return;
        }
        const handleInput = () => {
            component.aiState.typedLength = cleanHtmlText(getElementText(editableEl)).length;
        };
        editableEl.addEventListener("input", handleInput);
        cleanup = () => editableEl.removeEventListener("input", handleInput);
    };

    onMounted(() => component._aiSetupListener());
    onPatched(() => component._aiSetupListener());
    onWillUnmount(() => cleanup?.());
}

function shouldShowAiButton(component, editableEl) {
    if (component.props.readonly) {
        return false;
    }
    // read the typed length to re-render when the user types
    component.aiState.typedLength;
    if (editableEl) {
        return !!cleanHtmlText(getElementText(editableEl));
    }
    const val = component.props.record.data[component.props.name];
    return !!(val && cleanHtmlText(val));
}

// Patch the standard Multiline Text Field (web.TextField)
patch(TextField.prototype, {
    setup() {
        super.setup();
        this.dialog = useService("dialog");
        useAiButtonBehavior(this, () => this.textareaRef());
    },

    get shouldShowAiButton() {
        return shouldShowAiButton(this, this.textareaRef());
    },

    onAiDescriptionOpen() {
        const currentValue = this.props.record.data[this.props.name] || "";
        this.dialog.add(AiCopywriterDialog, {
            currentValue: currentValue,
            onSelected: (newValue) => {
                this.props.record.update({ [this.props.name]: newValue });
            },
        });
    },
});

// Patch the standard Single Line Char Field (web.CharField)
patch(CharField.prototype, {
    setup() {
        super.setup();
        this.dialog = useService("dialog");
        useAiButtonBehavior(this, () => this.input());
    },

    get shouldShowAiButton() {
        if (this.props.isPassword) {
            return false;
        }
        return shouldShowAiButton(this, this.input());
    },

    onAiDescriptionOpen() {
        const currentValue = this.props.record.data[this.props.name] || "";
        this.dialog.add(AiCopywriterDialog, {
            currentValue: currentValue,
            onSelected: (newValue) => {
                this.props.record.update({ [this.props.name]: newValue });
            },
        });
    },
});

// Patch the standard HTML Field (html_editor.HtmlField)
patch(HtmlField.prototype, {
    setup() {
        super.setup();
        this.dialog = useService("dialog");
        useAiButtonBehavior(this, () => this.editor?.editable);
    },

    onEditorLoad(editor) {
        const res = super.onEditorLoad(...arguments);
        // the editor is loaded after the field is mounted
        this._aiSetupListener?.();
        return res;
    },

    get shouldShowAiButton() {
        return shouldShowAiButton(this, this.editor?.editable);
    },

    onAiDescriptionOpen() {
        const currentValue = this.props.record.data[this.props.name] || "";
        this.dialog.add(AiCopywriterDialog, {
            currentValue: currentValue,
            onSelected: async (newValue) => {
                await this.props.record.update({ [this.props.name]: newValue });
                // Force sync update to the editor DOM element if active
                if (this.editor) {
                    this.editor.editable.innerHTML = newValue;
                    // `history.addStep` is named `history.commit` since Odoo 20
                    this.editor.shared.history?.commit();
                }
            },
        });
    },
});
