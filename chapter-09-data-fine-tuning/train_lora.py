# train_lora.py  (an example of structure; requires a GPU and was not run here; adapt to the installed versions)
import torch
from datasets import load_dataset
from peft import LoraConfig
from transformers import AutoModelForCausalLM, AutoTokenizer, BitsAndBytesConfig
from trl import SFTConfig, SFTTrainer

MODEL = "org/open-model-instruct"   # choose an open model, with a license compatible with your use

tok = AutoTokenizer.from_pretrained(MODEL)

quant = BitsAndBytesConfig(                      # QLoRA: base frozen at 4 bits (NF4)
    load_in_4bit=True, bnb_4bit_quant_type="nf4",
    bnb_4bit_compute_dtype=torch.bfloat16, bnb_4bit_use_double_quant=True,
)
model = AutoModelForCausalLM.from_pretrained(MODEL, quantization_config=quant, device_map="auto")

lora = LoraConfig(
    r=16, lora_alpha=32, lora_dropout=0.05,       # scale = 32 / 16 = 2
    target_modules="all-linear", task_type="CAUSAL_LM",
)

# Files generated in section 9.3: each line has {"messages": [...]}
data = load_dataset("json", data_files={"train": "data/v1/train.jsonl", "validation": "data/v1/validation.jsonl"})

cfg = SFTConfig(
    output_dir="outputs/extractor-lora-v1",
    num_train_epochs=2,
    per_device_train_batch_size=4, gradient_accumulation_steps=4,   # effective batch = 16
    learning_rate=2e-4, lr_scheduler_type="cosine", warmup_ratio=0.03,
    bf16=True, gradient_checkpointing=True,                          # saves activation memory
    logging_steps=10, eval_strategy="steps", eval_steps=50, save_strategy="steps", save_steps=50,
    seed=42,
)

trainer = SFTTrainer(model=model, args=cfg, train_dataset=data["train"], eval_dataset=data["validation"],
                     peft_config=lora, processing_class=tok)
trainer.train()
trainer.save_model("outputs/extractor-lora-v1/adapter")      # saves only the adapter (a few dozen MB)

# To serve with no extra latency: reload the base model at 16 bits and merge the adapter
#   from peft import PeftModel
#   base = AutoModelForCausalLM.from_pretrained(MODEL, torch_dtype=torch.bfloat16)
#   merged = PeftModel.from_pretrained(base, "outputs/extractor-lora-v1/adapter").merge_and_unload()
#   merged.save_pretrained("outputs/extractor-v1-merged"); tok.save_pretrained("outputs/extractor-v1-merged")
