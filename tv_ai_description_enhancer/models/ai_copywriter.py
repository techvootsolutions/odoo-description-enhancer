# -*- coding: utf-8 -*-

import json
import logging
import requests
from odoo import models, fields, api, _

_logger = logging.getLogger(__name__)

class AiCopywriter(models.TransientModel):
    _name = 'ai.copywriter'
    _description = 'AI Copywriter Helper'

    @api.model
    def generate_suggestions(self, text, mode):
        """
        Calls OpenAI (if configured) or falls back to keyless free Pollinations AI to generate 3 suggestions.
        Detects the input language and generates alternatives in the same language.
        """
        import re
        def clean_html(raw_html):
            if not raw_html:
                return ""
            # Remove HTML tags
            clean_text = re.sub(r'<[^>]*>', '', raw_html)
            # Remove HTML entities
            clean_text = clean_text.replace('&nbsp;', ' ').replace('&#160;', ' ').replace('&amp;', '&')
            return clean_text.strip()

        cleaned_input = clean_html(text)
        if not cleaned_input:
            return {
                'error': _('The input text cannot be empty.')
            }

        # Select custom prompting depending on mode selection
        prompt_instructions = {
            'correct': 'Correct spelling, grammar, punctuation, and improve readability.',
            'shorten': 'Make the description significantly shorter, concise, and straight to the point.',
            'lengthen': 'Add detail, explain the context, and make the description more complete and descriptive.',
            'friendly': 'Rewrite the text using a friendly, warm, approachable, and encouraging tone.',
            'professional': 'Rewrite the text using a highly professional, formal, polite, and work-appropriate business tone.',
            'persuasive': 'Rewrite the text to be convincing, marketing-oriented, compelling, and engaging to readers.'
        }

        instruction = prompt_instructions.get(mode, 'Rewrite and improve the text quality.')

        system_message = (
            "You are an expert AI copywriter assistant.\n"
            "Your task is to rewrite the input text provided by the user.\n"
            f"Goal: {instruction}\n"
            "CRITICAL: You must automatically detect the language of the input text (e.g. Gujarati, English, French, Hindi, etc.) "
            "and generate the 3 alternative options in the exact same detected language. "
            "For example, if the input text is in Gujarati, all 3 options must be returned in Gujarati. "
            "Produce exactly 3 distinct, high-quality alternatives.\n"
            "Your output must be returned STRICTLY as a JSON object with a single key 'options' mapping to a list of the 3 string alternatives. "
            "Do not wrap your output in markdown code blocks, do not write any additional explanation, intro, or outro. "
            "Return only valid raw JSON.\n"
            "Example response format:\n"
            "{\n"
            "  \"options\": [\n"
            "    \"First alternative proposal in the input language.\",\n"
            "    \"Second alternative proposal in the input language.\",\n"
            "    \"Third alternative proposal in the input language.\"\n"
            "  ]\n"
            "}"
        )

        # Get settings parameters
        # get_param() was removed in Odoo 20: use the typed getter
        get_str = self.env['ir.config_parameter'].sudo().get_str
        openai_api_key = get_str('tv_ai_description_enhancer.openai_api_key')
        openai_model = get_str('tv_ai_description_enhancer.openai_model') or 'gpt-4o-mini'

        if not openai_api_key:
            return {
                'error': _('Please configure your OpenAI API Key in General Settings > Integrations first.')
            }

        headers = {
            'Content-Type': 'application/json',
            'Authorization': f'Bearer {openai_api_key}'
        }
        
        payload = {
            'model': openai_model or 'gpt-4o-mini',
            'messages': [
                {'role': 'system', 'content': system_message},
                {'role': 'user', 'content': f"Input Text:\n{cleaned_input}"}
            ],
            'response_format': {'type': 'json_object'}
        }
        url = 'https://api.openai.com/v1/chat/completions'

        try:
            response = requests.post(
                url,
                headers=headers,
                json=payload,
                timeout=30
            )
            response.raise_for_status()
            
            content = response.text.strip()
            # Strip markdown wrappers if returned by the AI model
            if content.startswith("```"):
                first_newline = content.find("\n")
                if first_newline != -1:
                    content = content[first_newline:].strip()
                if content.endswith("```"):
                    content = content[:-3].strip()

            parsed_data = json.loads(content)
            
            # OpenAI returns choices wrapper
            choices = parsed_data.get('choices', [])
            if choices:
                message_content = choices[0].get('message', {}).get('content', '{}').strip()
                if message_content.startswith("```"):
                    first_nl = message_content.find("\n")
                    if first_nl != -1:
                        message_content = message_content[first_nl:].strip()
                    if message_content.endswith("```"):
                        message_content = message_content[:-3].strip()
                parsed_inner = json.loads(message_content)
                options = parsed_inner.get('options', [])
            else:
                options = []
                
        except Exception as e:
            _logger.error("AI API Error: %s", str(e))
            return {'error': _("Failed to generate suggestions. Error: %s") % str(e)}

        # Filter options and clean any HTML tags from output
        cleaned_options = [clean_html(opt) for opt in options if opt and isinstance(opt, str)]
        cleaned_options = [opt for opt in cleaned_options if opt]
        
        if not cleaned_options:
            return {'error': _("AI did not return any valid options.")}
            
        return {
            'options': cleaned_options
        }
