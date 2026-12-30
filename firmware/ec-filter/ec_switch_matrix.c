/* Copyright 2023 Cipulot
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 2 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 */

#include "ec_switch_matrix.h"
#include <hal/nrf_gpio.h>
#include "config.h"
#include "wait_api.h"
#include "adc_init.h"
#include <zephyr/kernel.h>


eeprom_ec_config_t ec_config;

static int16_t sw_value[MATRIX_ROWS][MATRIX_COLS];

static void init_row(void)
{
#ifdef CAP_MX_ENABLE
    nrf_gpio_cfg_input(DISCHARGE_PIN, NRF_GPIO_PIN_PULLDOWN);
    for (uint8_t idx = 0; idx < MATRIX_ROWS; idx++)
    {
        nrf_gpio_cfg(MATRIX_ROW_PINS[idx],
            NRF_GPIO_PIN_DIR_OUTPUT,
            NRF_GPIO_PIN_INPUT_DISCONNECT,
            NRF_GPIO_PIN_PULLDOWN, 
#ifdef MATRIX_HAS_GHOST
            GPIO_PIN_CNF_DRIVE_D0S1,   
#else
            NRF_GPIO_PIN_H0H1,
#endif
            NRF_GPIO_PIN_NOSENSE);    
        nrf_gpio_pin_clear(MATRIX_ROW_PINS[idx]);
    }
#else
#ifndef CAP_MX_ENABLE
    nrf_gpio_pin_clear(DISCHARGE_PIN);

    nrf_gpio_cfg(DISCHARGE_PIN,
        NRF_GPIO_PIN_DIR_OUTPUT,
        NRF_GPIO_PIN_INPUT_DISCONNECT,
        NRF_GPIO_PIN_NOPULL,
        NRF_GPIO_PIN_S0D1,
        NRF_GPIO_PIN_NOSENSE);
#endif
    for (uint8_t idx = 0; idx < MATRIX_ROWS; idx++)
    {
        nrf_gpio_cfg(MATRIX_ROW_PINS[idx],
            NRF_GPIO_PIN_DIR_OUTPUT,
            NRF_GPIO_PIN_INPUT_DISCONNECT,  
            NRF_GPIO_PIN_PULLDOWN, 
            NRF_GPIO_PIN_H0H1,
            NRF_GPIO_PIN_NOSENSE);    
        nrf_gpio_pin_clear(MATRIX_ROW_PINS[idx]);
    }
#endif
}

static void init_amux(void)
{
    for (uint8_t idx = 0; idx < AMUX_COUNT; idx++)
    {
        nrf_gpio_cfg(AMUX_EN_PINS[idx],
            NRF_GPIO_PIN_DIR_OUTPUT,
            NRF_GPIO_PIN_INPUT_DISCONNECT,
            NRF_GPIO_PIN_NOPULL, 
            NRF_GPIO_PIN_H0H1,
            NRF_GPIO_PIN_NOSENSE);    
        nrf_gpio_pin_clear(AMUX_EN_PINS[idx]);
    }
    for (uint8_t jdx = 0; jdx < AMUX_SEL_PINS_COUNT; jdx++)
    {
        nrf_gpio_cfg(MUX_SEL_PINS[jdx],
            NRF_GPIO_PIN_DIR_OUTPUT,
            NRF_GPIO_PIN_INPUT_DISCONNECT,
            NRF_GPIO_PIN_NOPULL, 
            NRF_GPIO_PIN_H0H1,
            NRF_GPIO_PIN_NOSENSE);   
    }
}

// Select the multiplexer channel of the specified multiplexer
static void select_amux_channel(uint8_t channel, uint8_t col) 
{
    // Get the channel for the specified multiplexer
    uint8_t ch = MATRIX_COL_CHANNELS[channel][col];
    // momentarily disable specified multiplexer
    nrf_gpio_pin_set(AMUX_EN_PINS[channel]);
    // Select the multiplexer channel
    for (uint8_t i = 0; i < AMUX_SEL_PINS_COUNT; i++)
    {
        nrf_gpio_pin_write(MUX_SEL_PINS[i], (ch >> i) & 1);
    }
    // re enable specified multiplexer
    nrf_gpio_pin_clear(AMUX_EN_PINS[channel]);
}

static void disable_unused_amux(uint8_t channel) {
    // disable all the other multiplexers apart from the current selected one
    for (uint8_t idx = 0; idx < AMUX_COUNT; idx++) {
        if (idx != channel) {
            nrf_gpio_pin_set(AMUX_EN_PINS[idx]);
        }
    }
}
static void discharge_capacitor(uint8_t row)
{
#ifndef CAP_MX_ENABLE
    nrf_gpio_pin_clear(DISCHARGE_PIN);
#endif
    nrf_gpio_pin_clear(MATRIX_ROW_PINS[row]);
}
static void charge_capacitor(uint8_t row)
{
#ifndef CAP_MX_ENABLE
    nrf_gpio_pin_set(DISCHARGE_PIN);
#endif
    nrf_gpio_pin_set(MATRIX_ROW_PINS[row]);
}

static void ec_readkey_raw(uint8_t row, int16_t* p_value)
{
    charge_capacitor(row);
#ifdef CAP_MX_ENABLE
    *p_value = nrf_gpio_pin_read(DISCHARGE_PIN) ? 1024 : 0;
    discharge_capacitor(row);
#else
    read_adc_value();
    discharge_capacitor(row);
    *p_value = adc_value;
#endif
}

/* Initialize the peripherals pins */
void ec_init(void)
{
    // Initialize drive lines
    init_row();
    init_amux();
}

int16_t ec_get_key_adc(uint8_t row, uint8_t col)
{
    if (row >= MATRIX_ROWS || col >= MATRIX_COLS) {
        return -1;
    }

    return sw_value[row][col];
}

#define NOISE_FLOOR_SAMPLE_COUNT 11

#if defined(STATIC_CAP_ENABLE) && !defined(CAP_MX_ENABLE)
static void sort_int16(int16_t *buf, uint8_t len)
{
    for (uint8_t i = 1; i < len; i++) {
        int16_t key = buf[i];
        int8_t j = i - 1;

        while (j >= 0 && buf[j] > key) {
            buf[j + 1] = buf[j];
            j--;
        }

        buf[j + 1] = key;
    }
}
#endif

// Calibration uses the same scan sequence without changing key states.
static void ec_scan_frame(int16_t values[MATRIX_ROWS][MATRIX_COLS], matrix_row_t *current_matrix)
{
#if defined(STATIC_CAP_ENABLE) && !defined(CAP_MX_ENABLE)
    set_adc_channel(STATIC_CAP_CHANNEL);
#endif

    uint8_t adjusted_col = 0;

    for (uint8_t amux = 0; amux < AMUX_COUNT; amux++)
    {

        disable_unused_amux(amux);

        for (uint8_t col = 0;
             col < AMUX_COL_CHANNELS_SIZES[amux];
             col++, adjusted_col++)
        {

            // 每列只切换一次 AMUX
            select_amux_channel(amux, col);

            for (uint8_t row = 0; row < MATRIX_ROWS; row++)
            {

                ec_readkey_raw(row, &values[row][adjusted_col]);
                
                // 正常扫描时更新按键状态
                if (current_matrix != NULL)
                {
                    ec_update_key(&current_matrix[row],
                                  row,
                                  adjusted_col,
                                  values[row][adjusted_col]);
                }
            }
        }
    }
}

void ec_noise_floor(void)
{
#if defined(STATIC_CAP_ENABLE) && !defined(CAP_MX_ENABLE)
    static int16_t samples[NOISE_FLOOR_SAMPLE_COUNT][MATRIX_ROWS][MATRIX_COLS];

    for (uint8_t sample = 0; sample < NOISE_FLOOR_SAMPLE_COUNT; sample++) {
        ec_scan_frame(samples[sample], NULL);
    }

    for (uint8_t row = 0; row < MATRIX_ROWS; row++) {
        for (uint8_t col = 0; col < MATRIX_COLS; col++) {
            int16_t buf[NOISE_FLOOR_SAMPLE_COUNT];

            for (uint8_t sample = 0; sample < NOISE_FLOOR_SAMPLE_COUNT; sample++) {
                buf[sample] = MIN(samples[sample][row][col], EXPECTED_NOISE_FLOOR);
            }

            sort_int16(buf, NOISE_FLOOR_SAMPLE_COUNT);

            ec_config.noise_floor[row][col] = buf[NOISE_FLOOR_SAMPLE_COUNT - 1];
        }
    }
    #endif
}

#ifndef CAP_MX_ENABLE
#define EC_CONFIRM_US   1000U  // 按下和释放共用的积分确认时间，单位 μs
#define EC_DECAY_RATE   2U     // 条件不满足时，积分以累加速度的两倍消退
#define EC_MAX_STEP_US  500U   // 单轮最多计入 500 μs，限制扫描卡顿的影响

#if EC_MAX_STEP_US >= EC_CONFIRM_US
#error "Each transition must require more than one sample"
#endif

static uint16_t ec_integral[MATRIX_ROWS][MATRIX_COLS]; // 每键独立保存待确认时间，初始为零
static uint16_t ec_scan_dt;                           // 本轮所有按键共用的计时步长
#endif

void ec_matrix_scan(matrix_row_t current_matrix[])
{
#ifndef CAP_MX_ENABLE
    static uint32_t previous;                                  // 上一轮开始时的计数值
    static bool initialized;                                   // 首轮没有可用的时间差
    const uint32_t now = k_cycle_get_32();                     // 每轮只读取一次计时器
    const uint32_t cycles = initialized ? now - previous : 0U; // 无符号相减可处理一次回绕
    const uint32_t us = k_cyc_to_us_floor32(cycles);           // 将计数差向下取整为微秒
    ec_scan_dt = MIN(us, EC_MAX_STEP_US);                      // 限制单次积分和消退步长
    previous = now;                                            // 保存本轮起点
    initialized = true;                                        // 后续扫描使用实际间隔
#endif
    ec_scan_frame(sw_value, current_matrix);                     // 扫描整帧并更新按键
}

// Rescale the value to a different range
uint16_t rescale(uint16_t x, uint16_t in_min, uint16_t in_max, uint16_t out_min, uint16_t out_max) {
    return (x - in_min) * (out_max - out_min) / (in_max - in_min) + out_min;
}

bool ec_update_key(matrix_row_t *current_row, uint8_t row, uint8_t col, int16_t sw_value)
{
    const matrix_row_t mask = (matrix_row_t)(1U << col); // 当前按键对应的矩阵位
    const bool down = (*current_row & mask) != 0;         // 读取已确认的按键状态
    int32_t signal = sw_value;                            // 保留有符号差值，避免低于基准时下溢
#ifndef CAP_MX_ENABLE
    signal -= ec_config.noise_floor[row][col];            // 静电容按键扣除独立基准
#endif
    const bool crossing = down ? signal < ec_config.release_offset    // 已按下时检查释放条件
                               : signal > ec_config.actuation_offset; // 未按下时检查按下条件

#ifndef CAP_MX_ENABLE
    uint16_t *acc = &ec_integral[row][col];               // 定位当前按键的积分
    if (!crossing) {                                       // 本轮不满足切换条件
        if (*acc == 0U) return false;                      // 稳定按键无积分，跳过消退计算和内存写回
        const uint32_t decay = ec_scan_dt * EC_DECAY_RATE; // 计算本轮应扣除的积分
        *acc -= MIN(*acc, decay);                          // 最多扣到零，防止无符号回绕
        return false;                                      // 保持原按键状态
    }

    const uint32_t sum = *acc + ec_scan_dt;                    // 累加本轮时间，使用宽类型比较
    *acc = sum < EC_CONFIRM_US ? sum : 0U;                             // 未达标则保留积分，达标则清零
    if (sum < EC_CONFIRM_US) return false;                             // 等待后续采样确认
#else
    if (!crossing) return false;                               // 机械按键直接按原阈值判断
#endif
    *current_row ^= mask;                                      // 确认后翻转当前按键位
    return true;                                               // 通知调用方按键状态已变化
}
