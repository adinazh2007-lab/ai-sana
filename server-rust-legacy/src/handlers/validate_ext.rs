use validator::Validate;

use crate::error::AppError;

/// Общая проверка входных данных через `validator`, с человекочитаемым сообщением.
pub fn validate<T: Validate>(input: &T) -> Result<(), AppError> {
    input.validate().map_err(|e| {
        let message = e
            .field_errors()
            .values()
            .flat_map(|errs| errs.iter())
            .filter_map(|err| err.message.as_ref().map(|m| m.to_string()))
            .collect::<Vec<_>>()
            .join("; ");
        AppError::Validation(if message.is_empty() { "некорректные данные запроса".to_string() } else { message })
    })
}
