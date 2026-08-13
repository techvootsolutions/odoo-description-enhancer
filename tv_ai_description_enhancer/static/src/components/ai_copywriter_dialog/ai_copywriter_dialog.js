/** @odoo-module **/

import { Component, useState } from "@odoo/owl";
import { Dialog } from "@web/core/dialog/dialog";
import { useService } from "@web/core/utils/hooks";

export class AiCopywriterDialog extends Component {
    static template = "tv_ai_description_enhancer.AiCopywriterDialog";
    static components = { Dialog };
    static props = {
        currentValue: { type: String, optional: true },
        onSelected: { type: Function },
        close: { type: Function },
    };

    setup() {
        this.orm = useService("orm");
        this.state = useState({
            mode: "correct",
            loading: false,
            suggestions: [],
            selectedSuggestion: null,
            error: null,
        });

        // Trigger default 'correct' suggestion generation on initialization
        this.generateSuggestions("correct");
    }

    async generateSuggestions(mode) {
        this.state.mode = mode;
        this.state.loading = true;
        this.state.error = null;
        this.state.suggestions = [];
        this.state.selectedSuggestion = null;

        try {
            const result = await this.orm.call(
                "ai.copywriter",
                "generate_suggestions",
                [],
                {
                    text: this.props.currentValue || "",
                    mode: mode,
                }
            );

            if (result && result.error) {
                this.state.error = result.error;
            } else if (result && result.options && result.options.length > 0) {
                this.state.suggestions = result.options;
                // Pre-select the first generated alternative
                this.state.selectedSuggestion = result.options[0];
            } else {
                this.state.error = "No suggestions returned from the AI. Please verify input text.";
            }
        } catch (err) {
            console.error("AI Copywriter RPC Error:", err);
            this.state.error = "An error occurred while calling the OpenAI server. Please check your network and settings.";
        } finally {
            this.state.loading = false;
        }
    }

    selectSuggestion(suggestion) {
        this.state.selectedSuggestion = suggestion;
    }

    onInsert() {
        if (this.state.selectedSuggestion) {
            this.props.onSelected(this.state.selectedSuggestion);
        }
        this.props.close();
    }

    onCancel() {
        this.props.close();
    }
}
