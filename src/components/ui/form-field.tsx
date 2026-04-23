import * as React from "react"
import {
    Controller,
    ControllerProps,
} from "react-hook-form"
import {
    FormFieldContext,
    FormItemContext,
    useFormField,
    type FormFieldContextValue,
    type FormItemContextValue,
} from "./form-utils"

export const FormField = <
    TFieldValues extends FieldValues = FieldValues,
    TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>
>({
    ...props
}: ControllerProps<TFieldValues, TName>) => {
    return (
        <FormFieldContext.Provider value={{ name: props.name }}>
            <Controller {...props} />
        </FormFieldContext.Provider>
    )
}
