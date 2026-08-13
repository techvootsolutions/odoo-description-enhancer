/** @odoo-module **/

import { patch } from "@web/core/utils/patch";
import { TextField } from "@web/views/fields/text/text_field";
import { CharField } from "@web/views/fields/char/char_field";
import { HtmlField } from "@html_editor/fields/html_field";
import { useService } from "@web/core/utils/hooks";
import { AiCopywriterDialog } from "../../components/ai_copywriter_dialog/ai_copywriter_dialog";
import { onMounted, onWillUnmount, onPatched, useState } from "@odoo/owl";

// Helper function to find the input/textarea or editable element in a component
function getEditableElement(component) {
    if (!component.el) {
        return null;
    }
    if (component.el.tagName === 'INPUT' || component.el.tagName === 'TEXTAREA' || component.el.getAttribute('contenteditable') === 'true') {
        return component.el;
    }
    return component.el.querySelector('.odoo-editor-editable') || 
           component.el.querySelector('[contenteditable="true"]') ||
           component.el.querySelector('textarea') || 
           component.el.querySelector('input');
}

// Helper function to get text content from input or contenteditable element
function getElementText(element) {
    if (!element) {
        return "";
    }
    return ('value' in element ? element.value : element.textContent) || "";
}

// Helper function to clean HTML tags and HTML entities (like &nbsp;)
function cleanHtmlText(html) {
    if (!html) {
        return "";
    }
    const str = typeof html === 'string' ? html : html.toString();
    return str
        .replace(/<[^>]*>/g, '') // remove HTML tags
        .replace(/&nbsp;/gi, '') // remove &nbsp;
        .replace(/&#160;/gi, '') // remove &#160;
        .replace(/\u00a0/g, '') // remove non-breaking spaces
        .trim();
}

// Helper hook to register event listener for input/typing to trigger reactive re-render
function useAiButtonBehavior(component, getValueText) {
    component.aiState = useState({
        typedLength: 0,
    });

    const setupListener = () => {
        if (component._cleanupInputListener) {
            return;
        }
        const editableEl = getEditableElement(component);
        if (editableEl) {
            const handleInput = () => {
                const text = getValueText ? getValueText(component, editableEl) : getElementText(editableEl);
                component.aiState.typedLength = cleanHtmlText(text).length;
            };
            editableEl.addEventListener("input", handleInput);
            component._cleanupInputListener = () => {
                if (editableEl) {
                    editableEl.removeEventListener("input", handleInput);
                }
            };
        }
    };

    onMounted(() => {
        setupListener();
    });

    onPatched(() => {
        setupListener();
    });

    onWillUnmount(() => {
        if (component._cleanupInputListener) {
            component._cleanupInputListener();
        }
    });
}

// Patch the standard Multiline Text Field (web.TextField)
patch(TextField.prototype, {
    setup() {
        super.setup();
        this.dialog = useService("dialog");
        useAiButtonBehavior(this);
    },

    get shouldShowAiButton() {
        if (this.props.readonly) {
            return false;
        }
        const editableEl = getEditableElement(this);
        if (editableEl) {
            return !!cleanHtmlText(getElementText(editableEl));
        }
        const val = this.props.record.data[this.props.name];
        return !!(val && cleanHtmlText(val));
    },

    onAiDescriptionOpen() {
        const currentValue = this.props.record.data[this.props.name] || "";
        this.dialog.add(AiCopywriterDialog, {
            currentValue: currentValue,
            onSelected: (newValue) => {
                this.props.record.update({ [this.props.name]: newValue });
            },
        });
    }
});

// Patch the standard Single Line Char Field (web.CharField)
patch(CharField.prototype, {
    setup() {
        super.setup();
        this.dialog = useService("dialog");
        useAiButtonBehavior(this);
    },

    get shouldShowAiButton() {
        if (this.props.readonly || this.props.isPassword) {
            return false;
        }
        const editableEl = getEditableElement(this);
        if (editableEl) {
            return !!cleanHtmlText(getElementText(editableEl));
        }
        const val = this.props.record.data[this.props.name];
        return !!(val && cleanHtmlText(val));
    },

    onAiDescriptionOpen() {
        const currentValue = this.props.record.data[this.props.name] || "";
        this.dialog.add(AiCopywriterDialog, {
            currentValue: currentValue,
            onSelected: (newValue) => {
                this.props.record.update({ [this.props.name]: newValue });
            },
        });
    }
});

// Patch the standard HTML Field (html_editor.HtmlField)
patch(HtmlField.prototype, {
    setup() {
        super.setup();
        this.dialog = useService("dialog");
        useAiButtonBehavior(this, (comp, el) => {
            return getElementText(el);
        });
    },

    get shouldShowAiButton() {
        if (this.props.readonly) {
            return false;
        }
        const editableEl = getEditableElement(this);
        if (editableEl) {
            return !!cleanHtmlText(getElementText(editableEl));
        }
        const val = this.props.record.data[this.props.name];
        return !!(val && cleanHtmlText(val));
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
                    this.editor.shared.history?.addStep();
                }
            },
        });
    }
});
