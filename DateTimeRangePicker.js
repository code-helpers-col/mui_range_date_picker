import { Box, Button, Collapse, Fade, Grow, Stack, Step, Stepper, TextField, Typography, Zoom } from '@mui/material';
import { DateCalendar, MultiSectionDigitalClock, TimeClock } from '@mui/x-date-pickers';
// 1. Importa las funciones necesarias de date-fns
import {
  format,
  isAfter,
  isBefore,
  isSameDay,
  setHours,
  setMinutes,
  setSeconds,
} from 'date-fns';
import { useContext, useState } from 'react';


import { LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFnsV3';

import * as Locales from 'date-fns/locale';

import { TaskActivityInfoContext } from '../provider/TaskActivityInfoProvider';

/**
 * Enumeración para los tipos de operación para las fechas.
 * @readonly
 * @enum {string}
 */
const TypeDateOperations = {
  START_DATE_DAY: 'start_date_day',
  START_DATE_TIME: 'start_date_time',
  END_DATE_DAY: 'end_date_day',
  END_DATE_TIME: 'end_date_time',
};


/**
 * @typedef {object} Dates
 * @property {Date} start_date - Fecha de inicio de la actividad
 * @property {Date} end_date -Fecha de término de la actividad
 */


export default ({
  defaultValues = {},
  handleClose = () => null,
}) => {

  const { language, translate } = useContext(TaskActivityInfoContext)

  function loadLocale(language) {
    return language.id.toLowerCase() == "es" ? Locales.es : Locales.enUS;
  }


  const _val = {};
  if (defaultValues.start_date) {
    _val['start_date'] = new Date(defaultValues.start_date);
  }
  if (defaultValues.end_date) {
    _val['end_date'] = new Date(defaultValues.end_date);
  }

  const [activeStep, setActiveStep] = useState(TypeDateOperations.START_DATE_DAY);
  const [value, setValue] = useState({ ..._val });
  const [errors, setErrors] = useState({});


  const onSelectTime = (selectedTime, type) => {
    const baseDate = value[type] ?? new Date();
    let newDate = setHours(baseDate, selectedTime.getHours());
    newDate = setMinutes(newDate, selectedTime.getMinutes());
    newDate = setSeconds(newDate, 0);
    const newValue = { ...value, [type]: newDate };
    if (newValue?.start_date && newValue?.end_date && isAfter(newValue.start_date, newValue.end_date)) {
      newValue.end_date.setHours(23, 59);
    }
    setValue({ ...newValue });
  };

  const onSelectDate = (date, type) => {
    setErrors({});
    const _date = value[type];
    if (_date) {
      date.setHours(_date.getHours(), _date.getMinutes())
    }
    const newValue = { ...value, [type]: date }
    newValue?.start_date && newValue?.end_date && isAfter(newValue.start_date, newValue.end_date)
      ? setValue({ [type]: date })
      : setValue({ ...newValue });
  };

  const closeHandler = () => {
    if (checkErrors()) return;
    handleClose(value);
  };

  const checkErrors = () => {
    const _errors = {
      start_date: !value.start_date,
      end_date: !value.end_date,
    };
    setErrors(_errors);
    return Object.values(_errors).some((val) => val);
  };


  /**
   * @param {Date} date - Fecha seleccionada en el selector
   * @param {TypeDateOperations} type - El tipo de operación a realizar.
   */
  const dateChangeHandler = (date, type) => {
    if (type === TypeDateOperations.START_DATE_DAY) {
      return onSelectDate(date, 'start_date');
    }
    if (type === TypeDateOperations.START_DATE_TIME) {
      return onSelectTime(date, 'start_date')
    }
    if (type === TypeDateOperations.END_DATE_DAY) {
      return onSelectDate(date, 'end_date')
    }
    if (type === TypeDateOperations.END_DATE_TIME) {
      return onSelectTime(date, 'end_date')
    }
  }

  return (
    <Stack>
      <Stack flexDirection={{ xs: 'column', md: 'row' }} justifyContent="center" gap={0.5} py={1}>
        <TextField
          label={translate('task_activity_info', 'start_date')}
          value={value.start_date ? format(value.start_date, 'Pp') : ''}
          onClick={() => setActiveStep(TypeDateOperations.START_DATE_DAY)}
          error={errors.start_date}
          focused={[TypeDateOperations.START_DATE_DAY, TypeDateOperations.START_DATE_TIME].includes(activeStep)}
        />
        <TextField
          label={translate('task_activity_info', 'end_date')}
          value={value.end_date ? format(value.end_date, 'Pp') : ''}
          onClick={() => setActiveStep(TypeDateOperations.END_DATE_DAY)}
          error={errors.end_date}
          focused={[TypeDateOperations.END_DATE_DAY, TypeDateOperations.END_DATE_TIME].includes(activeStep)}
        />
      </Stack>
      {Object.values(errors).some((val) => val) && (
        <Typography variant="caption" color="error">
          Date fields are missing
        </Typography>
      )}
      <Stack>
        <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={loadLocale(language)}>
          <Box display={{ xs: 'none', md: 'block' }}>
            <DatePickerSelector
              activeStep={activeStep}
              setActiveStep={setActiveStep}
              dates={value}
              dateChangeHandler={dateChangeHandler}
              finishHandler={closeHandler}
            />
          </Box>
          <Box display={{ md: 'none' }}>
            <MobileDatePickerSelector
              activeStep={activeStep}
              setActiveStep={setActiveStep}
              dates={value}
              dateChangeHandler={dateChangeHandler}
              finishHandler={closeHandler}
            />
          </Box>
        </LocalizationProvider>
      </Stack>
    </Stack>
  );
};

const MobileDatePickerSelector = ({
  dates = {},
  dateChangeHandler,
  finishHandler,
  activeStep,
  setActiveStep,
}) => {
  const { translate } = useContext(TaskActivityInfoContext);


  const nextStepHandler = () => {
    if (activeStep === TypeDateOperations.START_DATE_DAY)
      return setActiveStep(TypeDateOperations.START_DATE_TIME)
    if (activeStep === TypeDateOperations.START_DATE_TIME)
      return setActiveStep(TypeDateOperations.END_DATE_DAY)
    if (activeStep === TypeDateOperations.END_DATE_DAY)
      return setActiveStep(TypeDateOperations.END_DATE_TIME)
    if (activeStep === TypeDateOperations.END_DATE_TIME)
      return finishHandler();
  }

  // --- LÓGICA DE RESTRICCIONES AJUSTADA ---

  // Por defecto, no hay restricción de hora
  let minTimeForClock = null;

  // La restricción de hora SOLO se aplica si estamos en end_date y es el mismo día que start_date
  if (
    dates.start_date &&
    dates.end_date &&
    isSameDay(dates.start_date, dates.end_date)
  ) {
    minTimeForClock = dates.start_date;
  }

  return <Stack>
    <Stack sx={{ justifyContent: 'center', minHeight: "21rem" }}>
      <Zoom in={activeStep === TypeDateOperations.START_DATE_DAY}>
        <DateCalendar
          sx={{
            width: 'fit-content',
            display: activeStep === TypeDateOperations.START_DATE_DAY ? 'inherit' : 'none'
          }}
          value={dates.start_date ?? null}
          onChange={(newDate) => {
            dateChangeHandler(newDate, TypeDateOperations.START_DATE_DAY);
            nextStepHandler();
          }}
        />
      </Zoom>
      <Zoom in={activeStep === TypeDateOperations.START_DATE_TIME}>
        <TimeClock
          ampm
          ampmInClock
          sx={{
            width: 'fit-content',
            display: activeStep === TypeDateOperations.START_DATE_TIME ? 'inherit' : 'none'
          }}
          value={dates.start_date ?? null}
          onChange={(newDate) => dateChangeHandler(newDate, TypeDateOperations.START_DATE_TIME)}
        />
      </Zoom>
      <Zoom in={activeStep === TypeDateOperations.END_DATE_DAY}>
        <DateCalendar
          sx={{
            width: 'fit-content',
            display: activeStep === TypeDateOperations.END_DATE_DAY ? 'inherit' : 'none'
          }}
          value={dates.end_date ?? null}
          onChange={(newDate) => {
            dateChangeHandler(new Date(newDate.setHours(23, 59)), TypeDateOperations.END_DATE_DAY);
            nextStepHandler();
          }}
          shouldDisableDate={date => {
            const startDate = new Date(dates?.start_date ?? new Date());
            startDate.setHours(0, 0, 0);
            return dates.start_date && isBefore(date, startDate)
          }}
        />
      </Zoom>
      <Zoom in={activeStep === TypeDateOperations.END_DATE_TIME}>
        <TimeClock
          ampm
          ampmInClock
          sx={{
            width: 'fit-content',
            display: activeStep === TypeDateOperations.END_DATE_TIME ? 'inherit' : 'none'
          }}
          value={dates.end_date ?? null}
          onChange={(newDate) => dateChangeHandler(newDate, TypeDateOperations.END_DATE_TIME)}
          shouldDisableTime={(date) => dates.start_date && isBefore(date, minTimeForClock)}
        />
      </Zoom>
    </Stack>
    {[TypeDateOperations.END_DATE_TIME, TypeDateOperations.START_DATE_TIME].includes(activeStep) &&
      <Box ml="auto" >
        <Button onClick={nextStepHandler}>
          {translate('generals', 'btn_continue')}
        </Button>
      </Box>
    }
  </Stack>
}


const DatePickerSelector = ({
  dates = {},
  dateChangeHandler,
  finishHandler,
  activeStep,
  setActiveStep,
}) => {
  const { translate } = useContext(TaskActivityInfoContext);


  const nextStepHandler = () => {
    if ([TypeDateOperations.START_DATE_DAY, TypeDateOperations.START_DATE_TIME].includes(activeStep))
      return setActiveStep(TypeDateOperations.END_DATE_DAY)
    if ([TypeDateOperations.END_DATE_DAY, TypeDateOperations.END_DATE_TIME].includes(activeStep))
      return finishHandler();
  }

  // --- LÓGICA DE RESTRICCIONES AJUSTADA ---

  // Por defecto, no hay restricción de hora
  let minTimeForClock = null;

  // La restricción de hora SOLO se aplica si estamos en end_date y es el mismo día que start_date
  if (
    dates.start_date &&
    dates.end_date &&
    isSameDay(dates.start_date, dates.end_date)
  ) {
    minTimeForClock = dates.start_date;
  }

  return <Stack>
    <Grow in={[TypeDateOperations.START_DATE_DAY, TypeDateOperations.START_DATE_TIME].includes(activeStep)}>
      <Box
        display={[TypeDateOperations.START_DATE_DAY, TypeDateOperations.START_DATE_TIME].includes(activeStep) ? 'grid' : 'none'}
        gridTemplateColumns='1fr 1fr'
        alignItems='center'
      >
        <DateCalendar
          sx={{ width: 'fit-content' }}
          value={dates.start_date ?? null}
          onChange={(newDate) => dateChangeHandler(newDate, TypeDateOperations.START_DATE_DAY)}
        />
        <MultiSectionDigitalClock
          ampm
          sx={{ width: 'fit-content' }}
          value={dates.start_date ?? null}
          onChange={(newDate) => dateChangeHandler(newDate, TypeDateOperations.START_DATE_TIME)}
        />
      </Box>
    </Grow>
    <Grow in={[TypeDateOperations.END_DATE_DAY, TypeDateOperations.END_DATE_TIME].includes(activeStep)}>
      <Box
        display={[TypeDateOperations.END_DATE_DAY, TypeDateOperations.END_DATE_TIME].includes(activeStep) ? 'grid' : 'none'}
        gridTemplateColumns='1fr 1fr'
        alignItems='center'
      >
        <DateCalendar
          sx={{ width: 'fit-content' }}
          value={dates.end_date ?? null}
          onChange={(newDate) => dateChangeHandler(newDate, TypeDateOperations.END_DATE_DAY)}
          shouldDisableDate={date => dates.start_date && isBefore(date, dates.start_date)}
        />
        <MultiSectionDigitalClock
          ampm
          sx={{ width: 'fit-content' }}
          value={dates.end_date ?? null}
          onChange={(newDate) => dateChangeHandler(newDate, TypeDateOperations.END_DATE_TIME)}
          shouldDisableTime={(date) => dates.start_date && isBefore(date, dates.start_date)}
        />
      </Box>
    </Grow>
    <Box ml="auto">
      <Button onClick={nextStepHandler}>
        {translate('generals', 'btn_continue')}
      </Button>
    </Box>
  </Stack>
}
