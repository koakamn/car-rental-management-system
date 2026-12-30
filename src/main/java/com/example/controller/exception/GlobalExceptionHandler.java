package com.example.controller.exception;

import com.example.exception.BadRequestException;
import com.example.exception.ConflictException;
import com.example.exception.NotFoundException;
import jakarta.validation.ConstraintViolationException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.TransactionSystemException;
import org.springframework.validation.method.ParameterValidationResult;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

import java.time.Instant;
import java.util.stream.Collectors;

/**
 * Returns errors as RFC 9457 {@link ProblemDetail} JSON responses
 * so that the frontend can show a readable message to the user.
 */
@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);


    @Override
    protected ResponseEntity<Object> handleHandlerMethodValidationException(
            HandlerMethodValidationException ex,
            HttpHeaders headers,
            HttpStatusCode status,
            WebRequest request) {
        String message = ex.getParameterValidationResults().stream()
                .flatMap(this::formatParameterValidationResult)
                .collect(Collectors.joining("; "));
        if (message.isBlank()) {
            message = "Validation error";
        }
        log.debug("Method validation error: {}", message);
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .headers(headers)
                .body(buildProblem(HttpStatus.BAD_REQUEST, message));
    }

    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(
            MethodArgumentNotValidException ex,
            HttpHeaders headers,
            HttpStatusCode status,
            WebRequest request) {
        String message = ex.getBindingResult().getFieldErrors().stream()
                .map(err -> {
                    String msg = err.getDefaultMessage() != null ? err.getDefaultMessage() : "Invalid value";
                    return err.getField() + ": " + msg;
                })
                .collect(Collectors.joining("; "));
        if (message.isBlank()) {
            message = "Validation error";
        }
        log.debug("Request body validation error: {}", message);
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .headers(headers)
                .body(buildProblem(HttpStatus.BAD_REQUEST, message));
    }

    @ExceptionHandler(ConstraintViolationException.class)
    public ProblemDetail handleValidation(ConstraintViolationException exception) {
        String message = formatConstraintViolations(exception);
        log.debug("Validation error: {}", message);
        return buildProblem(HttpStatus.BAD_REQUEST, message);
    }

    @ExceptionHandler(BadRequestException.class)
    public ProblemDetail handleBadRequest(BadRequestException exception) {
        String message = exception.getMessage() != null && !exception.getMessage().isBlank()
                ? exception.getMessage()
                : "Bad request error";
        log.debug("Bad request: {}", message);
        return buildProblem(HttpStatus.BAD_REQUEST, message);
    }

    @ExceptionHandler(NotFoundException.class)
    public ProblemDetail handleNotFound(NotFoundException exception) {
        String message = exception.getMessage() != null && !exception.getMessage().isBlank()
                ? exception.getMessage()
                : "Not found error";
        log.debug("Not found: {}", message);
        return buildProblem(HttpStatus.NOT_FOUND, message);
    }

    @ExceptionHandler(ConflictException.class)
    public ProblemDetail handleConflict(ConflictException exception) {
        String message = exception.getMessage() != null && !exception.getMessage().isBlank()
                ? exception.getMessage()
                : "Conflict error";
        log.debug("Conflict: {}", message);
        return buildProblem(HttpStatus.CONFLICT, message);
    }

    @ExceptionHandler(TransactionSystemException.class)
    public ProblemDetail handleTransactionSystem(TransactionSystemException ex) {
        Throwable cause = ex;
        while (cause != null) {
            if (cause instanceof ConstraintViolationException cve) {
                String message = formatConstraintViolations(cve);
                log.warn("JPA validation failed on commit: {}", message);
                return buildProblem(HttpStatus.BAD_REQUEST, message);
            }
            cause = cause.getCause();
        }
        log.error("Transaction failed", ex);
        return buildProblem(HttpStatus.INTERNAL_SERVER_ERROR, "Internal server error");
    }

    @ExceptionHandler(Exception.class)
    public ProblemDetail handleUnhandledException(Exception exception) {
        log.error("Unhandled exception", exception);
        return buildProblem(HttpStatus.INTERNAL_SERVER_ERROR, "Internal server error");
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ProblemDetail handleDataIntegrityViolation(DataIntegrityViolationException ex){
        log.warn("Data integrity violation: {}", ex.getMostSpecificCause().getMessage());
        return buildProblem(HttpStatus.CONFLICT, "Operation violates data integrity constraints");

    }
    private ProblemDetail buildProblem(HttpStatus status, String detail) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, detail);
        problem.setTitle(status.getReasonPhrase());
        problem.setProperty("timestamp", Instant.now());
        return problem;
    }

    private java.util.stream.Stream<String> formatParameterValidationResult(ParameterValidationResult result) {
        String paramName = result.getMethodParameter().getParameterName();
        return result.getResolvableErrors().stream()
                .map(err -> {
                    String msg = err.getDefaultMessage() != null ? err.getDefaultMessage() : "Invalid value";
                    return paramName != null ? paramName + ": " + msg : msg;
                });
    }

    private String formatConstraintViolations(ConstraintViolationException ex){
        String message =  ex.getConstraintViolations().stream()
                .map(v -> {
                    String path = v.getPropertyPath().toString();
                    String field = path.contains(".")?path.substring(path.lastIndexOf('.')+ 1) : path;
                    return field + ": " + v.getMessage();
                })
                .collect(Collectors.joining("; "));
        return message.isBlank()? "Validation error" : message;
    }
}
