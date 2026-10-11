//! Сборка промптов для LLM. Все промпты требуют ответ "только в виде строгого JSON"
//! по заданной схеме - это упрощает парсинг serde на стороне сервиса (ai/mod.rs::complete_json).

use crate::domain::{Attraction, Country, StudentProfile};
use crate::services::travel_service::ScoredDestination;

const JSON_ONLY_RULE: &str =
    "Отвечай ТОЛЬКО одним валидным JSON-объектом без markdown, без пояснений до или после JSON, \
     без обратных кавычек. Если данных не хватает, используй разумные общие оценки, но не выдумывай \
     конкретные цифры стоимости обучения или стипендий - такие цифры бери только из предоставленных фактов.";

pub fn recommend_prompt(profile: &StudentProfile, rag_facts: &str) -> (String, String) {
    let system = format!(
        "Ты ИИ-советник по учёбе за рубежом в проекте AI Travel & Study Advisor. {JSON_ONLY_RULE} \
         Схема ответа: {{\"items\": [{{\"countrySlug\": string, \"countryName\": string, \
         \"matchPercent\": number (0-100), \"reasons\": [string, string, string]}}]}}. \
         Верни ровно столько элементов, сколько стран передано в фактах, отсортированных по matchPercent убыванию."
    );
    let user = format!(
        "Анкета абитуриента: GPA {gpa}, IELTS {ielts}, бюджет {budget} USD/месяц, направление \"{field}\".\n\n\
         Факты о странах (используй только их для конкретных цифр и названий вузов):\n{rag_facts}\n\n\
         Объясни для каждой страны тремя короткими пунктами, почему она подходит этому абитуриенту.",
        gpa = profile.gpa,
        ielts = profile.ielts,
        budget = profile.budget_usd,
        field = profile.field,
    );
    (system, user)
}

pub fn plan_prompt(profile: &StudentProfile, country: &Country, rag_facts: &str) -> (String, String) {
    let system = format!(
        "Ты ИИ-советник по подготовке к учёбе за рубежом. {JSON_ONLY_RULE} \
         Схема ответа: {{\"items\": [{{\"stage\": string, \"title\": string, \"description\": string, \
         \"monthFrom\": number, \"monthTo\": number}}]}}. Составь план на 6-12 месяцев из 6-9 пунктов, \
         месяцы считай от 1 (сейчас) до 12, пункты должны идти по возрастанию monthFrom."
    );
    let user = format!(
        "Абитуриент: GPA {gpa}, IELTS {ielts}, бюджет {budget} USD/месяц, направление \"{field}\". \
         Целевая страна: {country}.\n\nФакты о стране:\n{rag_facts}\n\n\
         Составь пошаговый план подготовки: документы, язык, экзамены, подача заявок, визы, финансы.",
        gpa = profile.gpa,
        ielts = profile.ielts,
        budget = profile.budget_usd,
        field = profile.field,
        country = country.name,
    );
    (system, user)
}

pub fn compare_prompt(countries: &[Country], rag_facts: &str) -> (String, String) {
    let names: Vec<&str> = countries.iter().map(|c| c.name.as_str()).collect();
    let system = format!(
        "Ты ИИ-советник по учёбе за рубежом. {JSON_ONLY_RULE} \
         Схема ответа: {{\"summary\": string}}. Summary - 3-5 предложений на русском языке, \
         сравнивающих страны по стоимости, языку обучения и шансам, без выдумывания цифр, \
         которых нет в фактах."
    );
    let user = format!(
        "Страны для сравнения: {}.\n\nФакты:\n{}\n\nСделай краткий вывод, какая страна подходит \
         для каких целей.",
        names.join(", "),
        rag_facts
    );
    (system, user)
}

pub fn travel_route_prompt(country: &Country, attractions: &[Attraction]) -> (String, String) {
    let list: Vec<String> = attractions.iter().map(|a| format!("- {}: {}", a.name, a.description)).collect();
    let system = format!(
        "Ты ИИ-гид по путешествиям. {JSON_ONLY_RULE} Схема ответа: {{\"routeIdea\": string}}. \
         routeIdea - 3-5 предложений с идеей маршрута по стране на основе переданных достопримечательностей."
    );
    let user = format!(
        "Страна: {}. Достопримечательности из базы проекта:\n{}\n\nПредложи логичный маршрут на несколько дней.",
        country.name,
        list.join("\n")
    );
    (system, user)
}

pub fn travel_recommend_prompt(destinations: &[ScoredDestination]) -> (String, String) {
    let system = format!(
        "Ты ИИ-гид по путешествиям. {JSON_ONLY_RULE} \
         Схема ответа: {{\"items\": [{{\"countrySlug\": string, \"description\": string}}]}}. \
         description - 1-2 коротких предложения о том, чем хороша страна именно для этой поездки."
    );
    let list: Vec<String> = destinations
        .iter()
        .map(|d| {
            format!(
                "- {} ({}): совпадение {}%, бюджет {} USD/нед, лучший сезон {}, достопримечательности: {}",
                d.country_name,
                d.country_slug,
                d.match_percent,
                d.weekly_budget_usd,
                d.best_season.as_deref().unwrap_or("любой"),
                d.top_attractions.join(", ")
            )
        })
        .collect();
    let user = format!("Направления для поездки:\n{}\n\nДобавь короткое привлекательное описание каждому.", list.join("\n"));
    (system, user)
}

pub fn chat_prompt(rag_facts: &str, profile_hint: &str, history_text: &str, question: &str) -> (String, String) {
    let system = "Ты ИИ-советник проекта AI Travel & Study Advisor. Отвечай кратко (3-6 предложений), \
         по-русски, дружелюбно, без markdown-таблиц. Используй только факты из блока \"База проекта\" \
         для конкретных цифр, иначе говори обобщённо и советуй проверить на официальных сайтах."
        .to_string();
    let user = format!(
        "База проекта:\n{rag_facts}\n\nАнкета пользователя: {profile_hint}\n\n\
         История диалога:\n{history_text}\n\nВопрос пользователя: {question}"
    );
    (system, user)
}
