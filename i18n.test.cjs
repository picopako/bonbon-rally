const assert=require('node:assert/strict')
const {test}=require('node:test')
const {codes,messages,format,detect}=require('./i18n.js')

test('language preference and regional fallback',()=>{
  for(const [tag,code] of Object.entries({
    'zh-CN':'zh-Hans','zh_HK':'zh-Hant','zh-TW':'zh-Hant','zh-MO':'zh-Hant',
    'zh-Hans-HK':'zh-Hans','zh-Hant-CN':'zh-Hant','ko-KR':'ko','ja-JP':'ja',
    'de-AT':'de','fr-CA':'fr','es-419':'es','en-GB':'en'
  }))assert.equal(detect([tag]),code)
  assert.equal(detect(['it','de-DE','en-US']),'de')
  assert.equal(detect(['pl']),'en')
  assert.equal(detect([]),'en')
})

test('every language has complete labels and matching placeholders',()=>{
  const slots=text=>text.match(/\{\d+\}/g)?.sort()??[]
  for(const [key,values] of Object.entries(messages)){
    assert.equal(values.length,codes.length,key)
    for(const value of values){
      assert.ok(value.trim(),key)
      assert.deepEqual(slots(value),slots(values[0]),key)
    }
  }
  for(const code of codes){
    assert.equal(format(code,'names').split(',').length,6)
    assert.match(format(code,'stats','Balanced',80,16),/Balanced.*80.*16/)
  }
})
